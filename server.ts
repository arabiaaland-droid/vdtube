import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import Database from "better-sqlite3";
import multer from "multer";
import { v4 as uuidv4 } from "uuid";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("vidstream.db");
const JWT_SECRET = "vidstream-super-secret-key";

// Initialize database tables
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT UNIQUE,
    email TEXT UNIQUE,
    password TEXT,
    avatar_url TEXT,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS videos (
    id TEXT PRIMARY KEY,
    title TEXT,
    description TEXT,
    video_url TEXT,
    thumbnail_url TEXT,
    user_id TEXT,
    views INTEGER DEFAULT 0,
    likes INTEGER DEFAULT 0,
    duration INTEGER DEFAULT 0,
    status TEXT DEFAULT 'approved',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE
  );

  CREATE TABLE IF NOT EXISTS tags (
    id TEXT PRIMARY KEY,
    name TEXT UNIQUE
  );

  CREATE TABLE IF NOT EXISTS video_categories (
    video_id TEXT,
    category_id TEXT,
    PRIMARY KEY(video_id, category_id),
    FOREIGN KEY(video_id) REFERENCES videos(id),
    FOREIGN KEY(category_id) REFERENCES categories(id)
  );

  CREATE TABLE IF NOT EXISTS video_tags (
    video_id TEXT,
    tag_id TEXT,
    PRIMARY KEY(video_id, tag_id),
    FOREIGN KEY(video_id) REFERENCES videos(id),
    FOREIGN KEY(tag_id) REFERENCES tags(id)
  );

  CREATE TABLE IF NOT EXISTS comments (
    id TEXT PRIMARY KEY,
    video_id TEXT,
    user_id TEXT,
    parent_comment_id TEXT,
    content TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(video_id) REFERENCES videos(id),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(parent_comment_id) REFERENCES comments(id)
  );

  CREATE TABLE IF NOT EXISTS comment_likes (
    comment_id TEXT,
    user_id TEXT,
    PRIMARY KEY(comment_id, user_id),
    FOREIGN KEY(comment_id) REFERENCES comments(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS likes (
    video_id TEXT,
    user_id TEXT,
    PRIMARY KEY(video_id, user_id),
    FOREIGN KEY(video_id) REFERENCES videos(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS subscriptions (
    subscriber_id TEXT,
    channel_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(subscriber_id, channel_id),
    FOREIGN KEY(subscriber_id) REFERENCES users(id),
    FOREIGN KEY(channel_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    message TEXT,
    video_id TEXT,
    is_read INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(video_id) REFERENCES videos(id)
  );

  CREATE TABLE IF NOT EXISTS playlists (
    id TEXT PRIMARY KEY,
    name TEXT,
    description TEXT,
    user_id TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS playlist_videos (
    playlist_id TEXT,
    video_id TEXT,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(playlist_id, video_id),
    FOREIGN KEY(playlist_id) REFERENCES playlists(id),
    FOREIGN KEY(video_id) REFERENCES videos(id)
  );
`);

// Migration: Add missing columns if they don't exist
try { db.exec("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'user'"); } catch (e) {}
try { db.exec("ALTER TABLE videos ADD COLUMN status TEXT DEFAULT 'approved'"); } catch (e) {}
try { db.exec("ALTER TABLE comments ADD COLUMN parent_comment_id TEXT"); } catch (e) {}

// Seed a default user if none exists
const userCount = db.prepare("SELECT count(*) as count FROM users").get() as { count: number };
if (userCount.count === 0) {
  const userId = uuidv4();
  const adminId = uuidv4();
  const hashedPassword = bcrypt.hashSync("password123", 10);
  
  db.prepare("INSERT INTO users (id, username, email, password, avatar_url, role) VALUES (?, ?, ?, ?, ?, ?)")
    .run(userId, "VidStream Official", "official@vidstream.com", hashedPassword, "https://picsum.photos/seed/vidstream/200/200", "user");
  
  db.prepare("INSERT INTO users (id, username, email, password, avatar_url, role) VALUES (?, ?, ?, ?, ?, ?)")
    .run(adminId, "Admin", "admin@vidstream.com", hashedPassword, "https://picsum.photos/seed/admin/200/200", "admin");

  // Seed initial categories
  const categories = ["Music", "Gaming", "Education", "Entertainment", "Technology", "Nature", "Sports", "News"];
  const insertCategory = db.prepare("INSERT OR IGNORE INTO categories (id, name) VALUES (?, ?)");
  categories.forEach(cat => insertCategory.run(uuidv4(), cat));

  // Seed some initial videos
  const seedVideos = [
    {
      id: uuidv4(),
      title: "Welcome to VidStream - The Future of Video Sharing",
      description: "Discover the amazing features of VidStream, your new favorite place for video content.",
      video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
      thumbnail_url: "https://picsum.photos/seed/welcome/1280/720",
      views: 125430,
      likes: 8500,
      duration: 596
    },
    {
      id: uuidv4(),
      title: "10 Tips for Better Video Content",
      description: "Learn how to create engaging videos that your audience will love.",
      video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
      thumbnail_url: "https://picsum.photos/seed/tips/1280/720",
      views: 45000,
      likes: 3200,
      duration: 653
    },
    {
      id: uuidv4(),
      title: "Nature's Beauty: 4K Cinematic Experience",
      description: "Relax and enjoy the stunning views of nature in high definition.",
      video_url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
      thumbnail_url: "https://picsum.photos/seed/nature/1280/720",
      views: 890000,
      likes: 120000,
      duration: 15
    }
  ];

  const insertVideo = db.prepare(`
    INSERT INTO videos (id, title, description, video_url, thumbnail_url, user_id, views, likes, duration)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  seedVideos.forEach(v => {
    insertVideo.run(v.id, v.title, v.description, v.video_url, v.thumbnail_url, userId, v.views, v.likes, v.duration);
  });
}

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Auth Middleware
const authenticateToken = (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}
app.use("/uploads", express.static(uploadsDir));

// Multer configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});
const upload = multer({ storage });

// Auth Routes
app.post("/api/auth/register", (req, res) => {
  const { username, email, password } = req.body;
  const hashedPassword = bcrypt.hashSync(password, 10);
  const id = uuidv4();
  const avatar_url = `https://picsum.photos/seed/${username}/200/200`;
  const role = email.includes("admin") ? "admin" : "user";

  try {
    db.prepare("INSERT INTO users (id, username, email, password, avatar_url, role) VALUES (?, ?, ?, ?, ?, ?)")
      .run(id, username, email, hashedPassword, avatar_url, role);
    
    const token = jwt.sign({ id, username, email, avatar_url, role }, JWT_SECRET);
    res.json({ token, user: { id, username, email, avatar_url, role } });
  } catch (e) {
    res.status(400).json({ error: "Username or email already exists" });
  }
});

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email) as any;

  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  const token = jwt.sign({ id: user.id, username: user.username, email: user.email, avatar_url: user.avatar_url, role: user.role }, JWT_SECRET);
  res.json({ token, user: { id: user.id, username: user.username, email: user.email, avatar_url: user.avatar_url, role: user.role } });
});

app.get("/api/auth/me", authenticateToken, (req: any, res) => {
  res.json(req.user);
});

// API Routes
app.get("/api/categories", (req, res) => {
  const categories = db.prepare("SELECT * FROM categories ORDER BY name ASC").all();
  res.json(categories);
});

app.get("/api/videos", (req, res) => {
  const { q, category, status } = req.query;
  let query = `
    SELECT DISTINCT v.*, u.username as author_name, u.avatar_url as author_avatar
    FROM videos v
    JOIN users u ON v.user_id = u.id
    LEFT JOIN video_categories vc ON v.id = vc.video_id
    LEFT JOIN categories c ON vc.category_id = c.id
    LEFT JOIN video_tags vt ON v.id = vt.video_id
    LEFT JOIN tags t ON vt.tag_id = t.id
    WHERE 1=1
  `;
  const params: any[] = [];

  if (status) {
    query += ` AND v.status = ?`;
    params.push(status);
  } else {
    query += ` AND v.status = 'approved'`;
  }

  if (q) {
    query += ` AND (v.title LIKE ? OR v.description LIKE ? OR t.name LIKE ?)`;
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }

  if (category) {
    query += ` AND c.name = ?`;
    params.push(category);
  }

  query += ` ORDER BY v.created_at DESC`;

  const videos = db.prepare(query).all(...params);
  res.json(videos);
});

app.get("/api/videos/me", authenticateToken, (req: any, res) => {
  const videos = db.prepare(`
    SELECT v.*, u.username as author_name, u.avatar_url as author_avatar
    FROM videos v
    JOIN users u ON v.user_id = u.id
    WHERE v.user_id = ?
    ORDER BY v.created_at DESC
  `).all(req.user.id);
  res.json(videos);
});

app.get("/api/videos/liked", authenticateToken, (req: any, res) => {
  const videos = db.prepare(`
    SELECT v.*, u.username as author_name, u.avatar_url as author_avatar
    FROM likes l
    JOIN videos v ON l.video_id = v.id
    JOIN users u ON v.user_id = u.id
    WHERE l.user_id = ?
    ORDER BY v.created_at DESC
  `).all(req.user.id);
  res.json(videos);
});

app.get("/api/videos/:id", (req, res) => {
  const video = db.prepare(`
    SELECT v.*, u.username as author_name, u.avatar_url as author_avatar
    FROM videos v
    JOIN users u ON v.user_id = u.id
    WHERE v.id = ?
  `).get(req.params.id) as any;

  if (!video) return res.status(404).json({ error: "Video not found" });

  // Increment views
  db.prepare("UPDATE videos SET views = views + 1 WHERE id = ?").run(req.params.id);

  const comments = db.prepare(`
    SELECT c.*, u.username as author_name, u.avatar_url as author_avatar,
    (SELECT COUNT(*) FROM comment_likes cl WHERE cl.comment_id = c.id) as likes
    FROM comments c
    JOIN users u ON c.user_id = u.id
    WHERE c.video_id = ?
    ORDER BY c.created_at DESC
  `).all(req.params.id);

  const categories = db.prepare(`
    SELECT c.* FROM categories c
    JOIN video_categories vc ON c.id = vc.category_id
    WHERE vc.video_id = ?
  `).all(req.params.id);

  const tags = db.prepare(`
    SELECT t.* FROM tags t
    JOIN video_tags vt ON t.id = vt.tag_id
    WHERE vt.video_id = ?
  `).all(req.params.id);

  res.json({ ...video, comments, categories, tags });
});

app.post("/api/videos", authenticateToken, upload.fields([{ name: "video" }, { name: "thumbnail" }]), (req: any, res) => {
  const { title, description, duration, categories, tags } = req.body;
  const files = req.files as { [fieldname: string]: Express.Multer.File[] };
  
  if (!files.video || !files.thumbnail) {
    return res.status(400).json({ error: "Missing video or thumbnail" });
  }

  const videoUrl = `/uploads/${files.video[0].filename}`;
  const thumbnailUrl = `/uploads/${files.thumbnail[0].filename}`;
  
  const id = uuidv4();
  
  // Use a transaction for consistency
  const transaction = db.transaction(() => {
    db.prepare(`
      INSERT INTO videos (id, title, description, video_url, thumbnail_url, user_id, duration)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, title, description, videoUrl, thumbnailUrl, req.user.id, parseInt(duration) || 0);

    if (categories) {
      const categoryList = JSON.parse(categories);
      const insertVideoCategory = db.prepare("INSERT INTO video_categories (video_id, category_id) VALUES (?, ?)");
      categoryList.forEach((catId: string) => {
        insertVideoCategory.run(id, catId);
      });
    }

    if (tags) {
      const tagList = JSON.parse(tags);
      const insertTag = db.prepare("INSERT OR IGNORE INTO tags (id, name) VALUES (?, ?)");
      const getTagByName = db.prepare("SELECT id FROM tags WHERE name = ?");
      const insertVideoTag = db.prepare("INSERT INTO video_tags (video_id, tag_id) VALUES (?, ?)");

      tagList.forEach((tagName: string) => {
        const normalizedTag = tagName.trim().toLowerCase();
        if (!normalizedTag) return;
        
        insertTag.run(uuidv4(), normalizedTag);
        const tag = getTagByName.get(normalizedTag) as { id: string };
        insertVideoTag.run(id, tag.id);
      });
    }
  });

  transaction();

  // Create notifications for subscribers
  const subscribers = db.prepare("SELECT subscriber_id FROM subscriptions WHERE channel_id = ?").all(req.user.id) as { subscriber_id: string }[];
  const insertNotification = db.prepare("INSERT INTO notifications (id, user_id, message, video_id) VALUES (?, ?, ?, ?)");
  subscribers.forEach(sub => {
    insertNotification.run(uuidv4(), sub.subscriber_id, `${req.user.username} uploaded a new video: ${title}`, id);
  });

  res.json({ id, title, videoUrl, thumbnailUrl });
});

app.post("/api/videos/:id/like", authenticateToken, (req: any, res) => {
  const videoId = req.params.id;

  try {
    db.prepare("INSERT INTO likes (video_id, user_id) VALUES (?, ?)").run(videoId, req.user.id);
    db.prepare("UPDATE videos SET likes = likes + 1 WHERE id = ?").run(videoId);
    res.json({ success: true });
  } catch (e) {
    // Already liked, so unlike
    db.prepare("DELETE FROM likes WHERE video_id = ? AND user_id = ?").run(videoId, req.user.id);
    db.prepare("UPDATE videos SET likes = likes - 1 WHERE id = ?").run(videoId);
    res.json({ success: true, unliked: true });
  }
});

app.post("/api/videos/:id/comments", authenticateToken, (req: any, res) => {
  const { content, parent_comment_id } = req.body;
  const videoId = req.params.id;

  const id = uuidv4();
  db.prepare("INSERT INTO comments (id, video_id, user_id, content, parent_comment_id) VALUES (?, ?, ?, ?, ?)")
    .run(id, videoId, req.user.id, content, parent_comment_id || null);

  const comment = db.prepare(`
    SELECT c.*, u.username as author_name, u.avatar_url as author_avatar, 0 as likes
    FROM comments c
    JOIN users u ON c.user_id = u.id
    WHERE c.id = ?
  `).get(id);

  res.json(comment);
});

app.post("/api/comments/:id/like", authenticateToken, (req: any, res) => {
  const commentId = req.params.id;
  try {
    db.prepare("INSERT INTO comment_likes (comment_id, user_id) VALUES (?, ?)").run(commentId, req.user.id);
    res.json({ success: true });
  } catch (e) {
    db.prepare("DELETE FROM comment_likes WHERE comment_id = ? AND user_id = ?").run(commentId, req.user.id);
    res.json({ success: true, unliked: true });
  }
});

// Subscription Routes
app.post("/api/users/:id/subscribe", authenticateToken, (req: any, res) => {
  const channelId = req.params.id;
  if (channelId === req.user.id) return res.status(400).json({ error: "Cannot subscribe to yourself" });

  try {
    db.prepare("INSERT INTO subscriptions (subscriber_id, channel_id) VALUES (?, ?)").run(req.user.id, channelId);
    res.json({ success: true });
  } catch (e) {
    db.prepare("DELETE FROM subscriptions WHERE subscriber_id = ? AND channel_id = ?").run(req.user.id, channelId);
    res.json({ success: true, unsubscribed: true });
  }
});

app.get("/api/subscriptions/check/:id", authenticateToken, (req: any, res) => {
  const sub = db.prepare("SELECT * FROM subscriptions WHERE subscriber_id = ? AND channel_id = ?").get(req.user.id, req.params.id);
  res.json({ subscribed: !!sub });
});

app.get("/api/subscriptions/videos", authenticateToken, (req: any, res) => {
  const videos = db.prepare(`
    SELECT v.*, u.username as author_name, u.avatar_url as author_avatar
    FROM videos v
    JOIN users u ON v.user_id = u.id
    JOIN subscriptions s ON v.user_id = s.channel_id
    WHERE s.subscriber_id = ? AND v.status = 'approved'
    ORDER BY v.created_at DESC
  `).all(req.user.id);
  res.json(videos);
});

// Notification Routes
app.get("/api/notifications", authenticateToken, (req: any, res) => {
  const notifications = db.prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50")
    .all(req.user.id);
  res.json(notifications);
});

app.post("/api/notifications/:id/read", authenticateToken, (req: any, res) => {
  db.prepare("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?").run(req.params.id, req.user.id);
  res.json({ success: true });
});

// Admin Moderation Routes
app.post("/api/admin/videos/:id/status", authenticateToken, (req: any, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: "Admin only" });
  const { status } = req.body;
  db.prepare("UPDATE videos SET status = ? WHERE id = ?").run(status, req.params.id);
  res.json({ success: true });
});

// Playlist Routes
app.get("/api/playlists", authenticateToken, (req: any, res) => {
  const playlists = db.prepare("SELECT * FROM playlists WHERE user_id = ? ORDER BY created_at DESC")
    .all(req.user.id);
  res.json(playlists);
});

app.post("/api/playlists", authenticateToken, (req: any, res) => {
  const { name, description } = req.body;
  const id = uuidv4();
  db.prepare("INSERT INTO playlists (id, name, description, user_id) VALUES (?, ?, ?, ?)")
    .run(id, name, description || "", req.user.id);
  res.json({ id, name, description });
});

app.get("/api/playlists/:id", authenticateToken, (req: any, res) => {
  const playlist = db.prepare("SELECT * FROM playlists WHERE id = ? AND user_id = ?")
    .get(req.params.id, req.user.id) as any;
  
  if (!playlist) return res.status(404).json({ error: "Playlist not found" });

  const videos = db.prepare(`
    SELECT v.*, u.username as author_name, u.avatar_url as author_avatar
    FROM playlist_videos pv
    JOIN videos v ON pv.video_id = v.id
    JOIN users u ON v.user_id = u.id
    WHERE pv.playlist_id = ?
    ORDER BY pv.added_at DESC
  `).all(req.params.id);

  res.json({ ...playlist, videos });
});

app.post("/api/playlists/:id/videos", authenticateToken, (req: any, res) => {
  const { videoId } = req.body;
  const playlistId = req.params.id;

  try {
    db.prepare("INSERT INTO playlist_videos (playlist_id, video_id) VALUES (?, ?)")
      .run(playlistId, videoId);
    res.json({ success: true });
  } catch (e) {
    res.status(400).json({ error: "Video already in playlist" });
  }
});

app.delete("/api/playlists/:id/videos/:videoId", authenticateToken, (req: any, res) => {
  db.prepare("DELETE FROM playlist_videos WHERE playlist_id = ? AND video_id = ?")
    .run(req.params.id, req.params.videoId);
  res.json({ success: true });
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
