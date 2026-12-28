import type { PageTable } from "@/lib/content";
import { inline } from "../Layout";

/** A content table rendered as a real table, scrolled inside its own box when it is wider than the column. */
export function DataTable({ table }: { table: PageTable }) {
  const columns = table.columns ?? [];
  if (!columns.length) return null;
  const checkedAt = table.lastCheckedAt;
  return (
    <figure className="ss-table-wrap">
      <div className="ss-scroll">
        <table className="ss-table">
          {table.caption ? <caption>{inline(table.caption)}</caption> : null}
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column} scope="col">{inline(column)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(table.rows ?? []).map((row, index) => (
              <tr key={index}>
                {row.cells.map((cell, cellIndex) => (
                  <td key={cellIndex}>{inline(cell)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {checkedAt ? (
        <figcaption>
          Checked <time dateTime={checkedAt}>{checkedAt}</time>
        </figcaption>
      ) : null}
    </figure>
  );
}
