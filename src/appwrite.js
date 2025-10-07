// src/appwrite.js
import { Client, TablesDB, Query, Account, ID } from "appwrite";

const ENDPOINT   = import.meta.env.VITE_APPWRITE_ENDPOINT;
const PROJECT_ID = import.meta.env.VITE_APPWRITE_PROJECT_ID;
const DB         = import.meta.env.VITE_APPWRITE_DATABASE_ID;
const TBL        = import.meta.env.VITE_APPWRITE_TABLE_ID;

const client = new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID);
const tables = new TablesDB(client);
const account = new Account(client);

async function ensureSession() {
  try { await account.get(); } catch { await account.createAnonymousSession(); }
}

export async function updateSearchCount(searchTerm, movie) {
  await ensureSession();
  if (!searchTerm?.trim()) return;

  const posterUrl = movie?.poster_path
    ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
    : "https://image.tmdb.org/t/p/w500";

  // FIND existing row (note: object style)
  const found = await tables.listRows({
    databaseId: DB,
    tableId: TBL,
    queries: [
      Query.equal("searchTerm", [searchTerm]),
      Query.limit(1),
    ],
  });

  if (found.total > 0) {
    const row = found.rows[0];
    // UPDATE (object param; `data` key required)
    return tables.updateRow({
      databaseId: DB,
      tableId: TBL,
      rowId: row.$id,
      data: {
        searchTerm,
        poster_url: posterUrl,
        count: (row.count ?? 0) + 1,
      },
    });
  }

  // CREATE (object param; `rowId` optional — use ID.unique())
  return tables.createRow({
    databaseId: DB,
    tableId: TBL,
    rowId: ID.unique(),
    data: {
      searchTerm,
      poster_url: posterUrl,
      count: 1,
    },
  });
}

export async function getTrendingMovies(limit = 5) {
  const res = await tables.listRows({
    databaseId: DB,
    tableId: TBL,
    queries: [Query.orderDesc("count"), Query.limit(limit)],
  });
  return res.rows;
}
