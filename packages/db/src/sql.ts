import type { EventEmitter } from "node:events";
import pg from "pg";

// pg zostawia w result.command tylko pierwsze słowo („ALTER” zamiast „ALTER TABLE”),
// dlatego pełny tag polecenia bierzemy z komunikatu protokołu.
export async function runSql(client: pg.Client, sql: string): Promise<string[]> {
  const { connection } = client as unknown as { connection: EventEmitter };
  const tags: string[] = [];
  const onComplete = (message: { text: string }) => tags.push(message.text);
  connection.on("commandComplete", onComplete);
  try {
    await client.query(sql);
    return tags;
  } finally {
    connection.off("commandComplete", onComplete);
  }
}
