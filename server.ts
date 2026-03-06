import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { v4 as uuidv4 } from "uuid";

const db = new Database("flowdoc.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS folders (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    parent_id TEXT,
    icon TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL, -- 'note' or 'document'
    title TEXT,
    content TEXT, -- JSON string for blocks
    folder_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(folder_id) REFERENCES folders(id)
  );

  CREATE TABLE IF NOT EXISTS tags (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS item_tags (
    item_id TEXT,
    tag_id TEXT,
    PRIMARY KEY(item_id, tag_id),
    FOREIGN KEY(item_id) REFERENCES items(id),
    FOREIGN KEY(tag_id) REFERENCES tags(id)
  );

  CREATE TABLE IF NOT EXISTS links (
    source_id TEXT,
    target_id TEXT,
    PRIMARY KEY(source_id, target_id),
    FOREIGN KEY(source_id) REFERENCES items(id),
    FOREIGN KEY(target_id) REFERENCES items(id)
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/items", (req, res) => {
    const { type, folder_id } = req.query;
    let query = "SELECT * FROM items";
    const params = [];

    if (type || folder_id) {
      query += " WHERE";
      if (type) {
        query += " type = ?";
        params.push(type);
      }
      if (folder_id) {
        if (type) query += " AND";
        query += " folder_id = ?";
        params.push(folder_id);
      }
    }
    query += " ORDER BY updated_at DESC";
    
    const items = db.prepare(query).all(...params);
    res.json(items);
  });

  app.get("/api/items/:id", (req, res) => {
    const item = db.prepare("SELECT * FROM items WHERE id = ?").get(req.params.id);
    if (!item) return res.status(404).json({ error: "Not found" });
    
    // Get tags
    const tags = db.prepare(`
      SELECT t.name FROM tags t
      JOIN item_tags it ON t.id = it.tag_id
      WHERE it.item_id = ?
    `).all(req.params.id);
    
    // Get backlinks
    const backlinks = db.prepare(`
      SELECT i.id, i.title, i.type FROM items i
      JOIN links l ON i.id = l.source_id
      WHERE l.target_id = ?
    `).all(req.params.id);

    res.json({ ...item, tags: tags.map(t => t.name), backlinks });
  });

  app.post("/api/items", (req, res) => {
    const { type, title, content, folder_id, tags } = req.body;
    const id = uuidv4();
    
    const insert = db.prepare(`
      INSERT INTO items (id, type, title, content, folder_id)
      VALUES (?, ?, ?, ?, ?)
    `);
    
    insert.run(id, type, title || "Untitled", content || "[]", folder_id || null);

    if (tags && Array.isArray(tags)) {
      tags.forEach(tagName => {
        let tag = db.prepare("SELECT id FROM tags WHERE name = ?").get(tagName);
        if (!tag) {
          const tagId = uuidv4();
          db.prepare("INSERT INTO tags (id, name) VALUES (?, ?)").run(tagId, tagName);
          tag = { id: tagId };
        }
        db.prepare("INSERT OR IGNORE INTO item_tags (item_id, tag_id) VALUES (?, ?)").run(id, tag.id);
      });
    }

    res.json({ id });
  });

  app.put("/api/items/:id", (req, res) => {
    const { title, content, folder_id, tags, links } = req.body;
    
    db.prepare(`
      UPDATE items 
      SET title = COALESCE(?, title), 
          content = COALESCE(?, content), 
          folder_id = COALESCE(?, folder_id),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(title, content, folder_id, req.params.id);

    if (tags) {
      db.prepare("DELETE FROM item_tags WHERE item_id = ?").run(req.params.id);
      tags.forEach(tagName => {
        let tag = db.prepare("SELECT id FROM tags WHERE name = ?").get(tagName);
        if (!tag) {
          const tagId = uuidv4();
          db.prepare("INSERT INTO tags (id, name) VALUES (?, ?)").run(tagId, tagName);
          tag = { id: tagId };
        }
        db.prepare("INSERT OR IGNORE INTO item_tags (item_id, tag_id) VALUES (?, ?)").run(req.params.id, tag.id);
      });
    }

    if (links) {
      db.prepare("DELETE FROM links WHERE source_id = ?").run(req.params.id);
      links.forEach(targetId => {
        db.prepare("INSERT OR IGNORE INTO links (source_id, target_id) VALUES (?, ?)").run(req.params.id, targetId);
      });
    }

    res.json({ success: true });
  });

  app.delete("/api/items/:id", (req, res) => {
    db.prepare("DELETE FROM items WHERE id = ?").run(req.params.id);
    db.prepare("DELETE FROM item_tags WHERE item_id = ?").run(req.params.id);
    db.prepare("DELETE FROM links WHERE source_id = ? OR target_id = ?").run(req.params.id, req.params.id);
    res.json({ success: true });
  });

  app.get("/api/folders", (req, res) => {
    const folders = db.prepare("SELECT * FROM folders ORDER BY created_at ASC").all();
    res.json(folders);
  });

  app.put("/api/folders/:id", (req, res) => {
    const { name, icon } = req.body;
    db.prepare("UPDATE folders SET name = COALESCE(?, name), icon = COALESCE(?, icon) WHERE id = ?").run(name, icon, req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/folders/:id", (req, res) => {
    db.prepare("DELETE FROM folders WHERE id = ?").run(req.params.id);
    db.prepare("UPDATE items SET folder_id = NULL WHERE folder_id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.post("/api/folders", (req, res) => {
    const { name, parent_id, icon } = req.body;
    const id = uuidv4();
    db.prepare("INSERT INTO folders (id, name, parent_id, icon) VALUES (?, ?, ?, ?)").run(id, name, parent_id || null, icon || null);
    res.json({ id });
  });

  app.get("/api/tags", (req, res) => {
    const tags = db.prepare("SELECT * FROM tags").all();
    res.json(tags);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
