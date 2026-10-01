/**
 * clickhouse.js — the store, over its HTTP interface, in about a hundred lines.
 *
 * **NO CLIENT LIBRARY, AND THAT IS A DECISION.** ClickHouse's HTTP interface is a POST with
 * SQL in the body; the official npm client is a dependency, a version to track, a native
 * build risk on the shared host's aarch64, and a thing to audit. What this file needs is
 * insert, query and ping. Three functions is cheaper than a dependency and there is nothing
 * in the difference that a buyer would ever see.
 *
 * **THE CREDENTIAL IS READ FROM THE PROCESS ENVIRONMENT AND NEVER LEAVES THIS FILE.** It is
 * not in the browser bundle — there is no build argument that could put it there — it is not
 * in a log line, and it is not in anything `/api/config` serves. The browser is told the
 * host's public name and nothing else.
 *
 * **ABSENCE IS A SUPPORTED STATE.** With no store configured the API runs with an in-memory
 * window and says so in the source line the browser prints. That is the shared host's
 * configuration, and it must not read as a degraded mode that somebody forgot to finish.
 *
 * @module api/clickhouse
 */

/** How long a query may take before it is abandoned, in milliseconds. */
const TIMEOUT_MS = 8_000;

/**
 * Creates a client, or returns null when no store is configured.
 *
 * @param {object} env the process environment
 * @returns {object|null} the client, or null when there is no store
 */
export function createClickHouse(env) {
  const url = env.SZS_CLICKHOUSE_URL;
  if (!url) return null;

  const database = env.SZS_CLICKHOUSE_DB ?? 'szs';
  const user = env.SZS_CLICKHOUSE_USER ?? 'default';
  const password = env.SZS_CLICKHOUSE_PASSWORD ?? '';

  /**
   * Sends one statement.
   * @param {string} sql the statement
   * @param {string} [body] rows to append, for an insert
   * @returns {Promise<string>} the response text
   */
  async function send(sql, body) {
    const target = new URL(url);
    target.searchParams.set('database', database);
    target.searchParams.set('query', sql);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(target, {
        method: 'POST',
        // BASIC AUTH OVER THE CONTAINER NETWORK. The store is not published outside the
        // compose network in either configuration; the runbook says so and the compose file
        // enforces it by not mapping a port.
        headers: {
          Authorization: `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`,
          'Content-Type': 'text/plain; charset=utf-8',
        },
        body: body ?? '',
        signal: controller.signal,
      });
      const text = await res.text();
      if (!res.ok) {
        // THE STATEMENT IS IN THE MESSAGE; THE CREDENTIAL NEVER IS. An error that echoed
        // the request would put the password in a log the first time a query failed.
        throw new Error(
          `ClickHouse refused a statement with ${res.status}: ${text.slice(0, 300)}`,
        );
      }
      return text;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    /** Where this store is, for the runbook. Never the credential. */
    describe: () => `${new URL(url).host}/${database}`,

    /**
     * Whether the store is reachable.
     * @returns {Promise<boolean>} true when it answers
     */
    async ping() {
      try {
        await send('SELECT 1');
        return true;
      } catch {
        return false;
      }
    },

    /**
     * Runs a query and returns its rows.
     * @param {string} sql the query, without a FORMAT clause
     * @returns {Promise<Array<object>>} the rows
     */
    async query(sql) {
      const text = await send(`${sql} FORMAT JSONEachRow`);
      return text.split('\n').filter(Boolean).map((line) => JSON.parse(line));
    },

    /**
     * Inserts rows.
     *
     * **A ROW WITHOUT A QUALITY IS NOT WRITTEN.** The check is here as well as at the
     * envelope because this is the last place before the data becomes history, and history
     * that cannot say whether it was measured is history nobody can safely aggregate.
     *
     * @param {string} table the table, unqualified
     * @param {Array<object>} rows the rows
     * @returns {Promise<number>} how many rows were written
     */
    async insert(table, rows) {
      if (rows.length === 0) return 0;
      if (table === 'readings') {
        for (const row of rows) {
          if (row.quality !== 'measured' && row.quality !== 'simulated') {
            throw new Error(
              'a reading reached the store stating no quality. Every row is either '
              + 'measured or simulated, and a reader is entitled to know which.',
            );
          }
        }
      }
      const body = rows.map((r) => JSON.stringify(r)).join('\n');
      await send(`INSERT INTO ${table} FORMAT JSONEachRow`, body);
      return rows.length;
    },

    /**
     * How deep the history actually goes, in words, for the source sentence.
     *
     * **ASKED, NOT ASSUMED.** The schema declares thirty days; what the store HOLDS is
     * however long it has been running, which on a machine started this morning is four
     * hours. A screen that says "30 days" over four hours of data is a screen making a
     * promise the store cannot keep.
     *
     * @param {'demo'|'live'} [dataSource] one source's history (broker-fed-both-modes)
     * @returns {Promise<string>} the depth
     */
    async depth(dataSource) {
      try {
        const where = dataSource === 'demo' || dataSource === 'live' ? ` WHERE data_source = '${dataSource}'` : '';
        const [row] = await this.query(
          `SELECT min(at) AS oldest, count() AS rows FROM readings${where}`,
        );
        if (!row || !row.rows || Number(row.rows) === 0) {
          return 'the store is empty; nothing has been written yet';
        }
        const oldest = new Date(row.oldest);
        const days = Math.max(0, Math.floor((Date.now() - oldest.getTime()) / 86_400_000));
        const held = days === 0
          ? 'less than a day'
          : `${days} day${days === 1 ? '' : 's'}`;
        return `${Number(row.rows).toLocaleString('en-SG')} readings over ${held}, `
          + 'kept 30 days raw and 400 days as daily aggregates';
      } catch {
        return 'the store did not answer; nothing on screen is coming from it';
      }
    },
  };
}
