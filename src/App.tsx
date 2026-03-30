import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Link, useParams, useNavigate, useLocation } from "react-router-dom";
import { 
  Home as HomeIcon, 
  Compass, 
  PlaySquare, 
  Clock, 
  ThumbsUp, 
  Share2, 
  MoreVertical, 
  Search, 
  Menu, 
  Video, 
  Bell, 
  User,
  Upload as UploadIcon,
  MessageSquare,
  Eye,
  Plus,
  Trash2,
  List
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Types
interface VideoData {
  id: string;
  title: string;
  description: string;
  video_url: string;
  thumbnail_url: string;
  user_id: string;
  author_name: string;
  author_avatar: string;
  views: number;
  likes: number;
  duration: number;
  created_at: string;
  comments?: CommentData[];
  categories?: { id: string, name: string }[];
  tags?: { id: string, name: string }[];
}

interface CategoryData {
  id: string;
  name: string;
}

interface CommentData {
  id: string;
  video_id: string;
  user_id: string;
  parent_comment_id: string | null;
  author_name: string;
  author_avatar: string;
  content: string;
  likes: number;
  created_at: string;
  replies?: CommentData[];
}

interface NotificationData {
  id: string;
  user_id: string;
  message: string;
  video_id: string;
  is_read: number;
  created_at: string;
}

interface PlaylistData {
  id: string;
  name: string;
  description: string;
  user_id: string;
  created_at: string;
  videos?: VideoData[];
}

interface UserData {
  id: string;
  username: string;
  email: string;
  avatar_url: string;
  role: string;
}

// Components
const SidebarItem = ({ icon: Icon, label, active = false }: { icon: any, label: string, active?: boolean }) => (
  <div className={`flex items-center gap-4 px-3 py-2 rounded-lg cursor-pointer transition-colors ${active ? 'bg-zinc-100 dark:bg-zinc-800' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}>
    <Icon size={20} className={active ? 'text-red-600' : 'text-zinc-700 dark:text-zinc-300'} />
    <span className={`text-sm ${active ? 'font-medium' : 'font-normal'}`}>{label}</span>
  </div>
);

const VideoCard = ({ video }: { video: VideoData }) => {
  const formatDuration = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Link to={`/watch/${video.id}`} className="group flex flex-col gap-3">
      <div className="relative aspect-video rounded-xl overflow-hidden bg-zinc-200 dark:bg-zinc-800">
        <img 
          src={video.thumbnail_url} 
          alt={video.title} 
          className="w-full h-full object-cover transition-transform group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
        <div className="absolute bottom-2 right-2 px-1 py-0.5 bg-black/80 text-white text-[10px] font-medium rounded">
          {formatDuration(video.duration)}
        </div>
      </div>
      <div className="flex gap-3">
        <img 
          src={video.author_avatar} 
          alt={video.author_name} 
          className="w-9 h-9 rounded-full object-cover"
          referrerPolicy="no-referrer"
        />
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-semibold line-clamp-2 leading-tight group-hover:text-red-600 transition-colors">
            {video.title}
          </h3>
          <div className="text-xs text-zinc-600 dark:text-zinc-400">
            <p className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors">{video.author_name}</p>
            <p>{video.views.toLocaleString()} views • {new Date(video.created_at).toLocaleDateString()}</p>
          </div>
        </div>
      </div>
    </Link>
  );
};

const NotificationDropdown = ({ token }: { token: string | null }) => {
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (token && isOpen) {
      fetch("/api/notifications", {
        headers: { "Authorization": `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => setNotifications(data));
    }
  }, [token, isOpen]);

  const markAsRead = async (id: string, videoId: string) => {
    if (!token) return;
    await fetch(`/api/notifications/${id}/read`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}` }
    });
    setIsOpen(false);
    navigate(`/watch/${videoId}`);
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full relative"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 bg-red-600 text-white text-[10px] flex items-center justify-center rounded-full">
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute right-0 mt-2 w-80 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl z-50 overflow-hidden"
          >
            <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 font-bold">
              Notifications
            </div>
            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 && (
                <div className="p-8 text-center text-zinc-500 text-sm">
                  No notifications yet
                </div>
              )}
              {notifications.map(n => (
                <button 
                  key={n.id}
                  onClick={() => markAsRead(n.id, n.video_id)}
                  className={`w-full text-left p-4 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors border-b border-zinc-100 dark:border-zinc-800 last:border-0 ${!n.is_read ? 'bg-blue-50/50 dark:bg-blue-900/10' : ''}`}
                >
                  <p className="text-sm">{n.message}</p>
                  <p className="text-[10px] text-zinc-500 mt-1">{new Date(n.created_at).toLocaleString()}</p>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const SubscribeButton = ({ channelId, token }: { channelId: string, token: string | null }) => {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token && channelId) {
      fetch(`/api/subscriptions/check/${channelId}`, {
        headers: { "Authorization": `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          setIsSubscribed(data.subscribed);
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, [channelId, token]);

  const toggleSubscribe = async () => {
    if (!token) return alert("Please sign in to subscribe");
    const res = await fetch(`/api/users/${channelId}/subscribe`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (res.ok) {
      const data = await res.json();
      setIsSubscribed(!data.unsubscribed);
    }
  };

  if (loading) return <div className="w-24 h-9 bg-zinc-200 dark:bg-zinc-800 animate-pulse rounded-full" />;

  return (
    <button 
      onClick={toggleSubscribe}
      className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${isSubscribed ? 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700' : 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 hover:opacity-90'}`}
    >
      {isSubscribed ? 'Subscribed' : 'Subscribe'}
    </button>
  );
};

const CommentItem = ({ comment, onReply, onLike, token, depth = 0 }: { comment: CommentData, onReply: (id: string) => void, onLike: (id: string) => void, token: string | null, depth?: number }) => {
  const [showReplyInput, setShowReplyInput] = useState(false);
  const [replyContent, setReplyContent] = useState("");

  const handleReplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyContent.trim()) return;
    onReply(replyContent);
    setReplyContent("");
    setShowReplyInput(false);
  };

  return (
    <div className={`flex gap-4 ${depth > 0 ? 'ml-12 mt-4' : ''}`}>
      <img src={comment.author_avatar} alt={comment.author_name} className="w-10 h-10 rounded-full object-cover" referrerPolicy="no-referrer" />
      <div className="flex-1 flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold">@{comment.author_name.toLowerCase().replace(/\s+/g, '')}</span>
          <span className="text-xs text-zinc-500">{new Date(comment.created_at).toLocaleDateString()}</span>
        </div>
        <p className="text-sm">{comment.content}</p>
        <div className="flex items-center gap-4 mt-2">
          <button 
            onClick={() => onLike(comment.id)}
            className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            <ThumbsUp size={14} /> {comment.likes}
          </button>
          <button 
            onClick={() => setShowReplyInput(!showReplyInput)}
            className="text-xs text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Reply
          </button>
        </div>

        {showReplyInput && (
          <form onSubmit={handleReplySubmit} className="mt-4 flex flex-col gap-2">
            <input 
              type="text" 
              autoFocus
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              placeholder="Add a reply..." 
              className="w-full bg-transparent border-b border-zinc-300 dark:border-zinc-700 focus:border-zinc-900 dark:focus:border-white transition-colors py-1 outline-none text-sm"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowReplyInput(false)} className="px-3 py-1.5 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full">Cancel</button>
              <button 
                disabled={!replyContent.trim()}
                className="px-3 py-1.5 bg-blue-600 text-white rounded-full text-xs font-medium disabled:opacity-50"
              >
                Reply
              </button>
            </div>
          </form>
        )}

        {comment.replies && comment.replies.map(reply => (
          <CommentItem 
            key={reply.id} 
            comment={reply} 
            onReply={(content) => {
              // This is a bit tricky with nested comments, usually we'd pass a more complex handler
              // For simplicity, we'll handle replies at the top level
            }} 
            onLike={onLike}
            token={token}
            depth={depth + 1}
          />
        ))}
      </div>
    </div>
  );
};

const Navbar = ({ user, token, onAuthClick, onLogout }: { user: UserData | null, token: string | null, onAuthClick: () => void, onLogout: () => void }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const navigate = useNavigate();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate("/");
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 h-14 bg-white dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between px-4 z-50">
      <div className="flex items-center gap-4">
        <button className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full">
          <Menu size={20} />
        </button>
        <Link to="/" className="flex items-center gap-1">
          <div className="w-8 h-6 bg-red-600 rounded flex items-center justify-center">
            <div className="w-0 h-0 border-t-[4px] border-t-transparent border-l-[7px] border-l-white border-b-[4px] border-b-transparent ml-0.5" />
          </div>
          <span className="font-bold text-xl tracking-tighter">VidStream</span>
        </Link>
      </div>

      <div className="flex-1 max-w-2xl px-8 hidden md:flex">
        <form onSubmit={handleSearch} className="flex w-full">
          <div className="flex-1 flex items-center bg-zinc-50 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-l-full px-4 focus-within:border-blue-500">
            <Search size={18} className="text-zinc-400" />
            <input 
              type="text" 
              placeholder="Search" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent border-none focus:ring-0 text-sm px-3 py-1.5"
            />
          </div>
          <button type="submit" className="px-5 bg-zinc-100 dark:bg-zinc-800 border border-l-0 border-zinc-300 dark:border-zinc-700 rounded-r-full hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors">
            <Search size={18} />
          </button>
        </form>
      </div>

      <div className="flex items-center gap-2">
        {user ? (
          <>
            <Link to="/upload" className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full">
              <Video size={20} />
            </Link>
            <NotificationDropdown token={token} />
            <div className="group relative">
              <button className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden ml-2">
                <img src={user.avatar_url} alt="Profile" referrerPolicy="no-referrer" />
              </button>
              <div className="absolute right-0 top-full mt-2 w-48 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all p-2">
                <div className="px-3 py-2 border-b border-zinc-100 dark:border-zinc-800 mb-2">
                  <p className="text-sm font-bold">{user.username}</p>
                  <p className="text-xs text-zinc-500">{user.email}</p>
                  {user.role === 'admin' && (
                    <span className="mt-1 inline-block px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-600 text-[10px] font-bold rounded uppercase tracking-wider">
                      Admin
                    </span>
                  )}
                </div>
                {user.role === 'admin' && (
                  <Link to="/admin" className="w-full block text-left px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg">
                    Admin Dashboard
                  </Link>
                )}
                <button onClick={onLogout} className="w-full text-left px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-red-600">
                  Sign out
                </button>
              </div>
            </div>
          </>
        ) : (
          <button 
            onClick={onAuthClick}
            className="flex items-center gap-2 px-3 py-1.5 border border-zinc-200 dark:border-zinc-700 rounded-full text-blue-600 text-sm font-medium hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
          >
            <User size={18} />
            Sign in
          </button>
        )}
      </div>
    </nav>
  );
};

const Sidebar = ({ user }: { user: UserData | null }) => (
  <aside className="fixed left-0 top-14 bottom-0 w-60 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 overflow-y-auto hidden lg:block p-3">
    <div className="flex flex-col gap-1">
      <Link to="/"><SidebarItem icon={HomeIcon} label="Home" active /></Link>
      <SidebarItem icon={Compass} label="Explore" />
      <div className="h-px bg-zinc-200 dark:bg-zinc-800 my-3 mx-3" />
      {user ? (
        <>
          <Link to="/subscriptions"><SidebarItem icon={PlaySquare} label="Subscriptions" /></Link>
          <Link to="/videos/me"><SidebarItem icon={PlaySquare} label="Your videos" /></Link>
          <Link to="/videos/liked"><SidebarItem icon={ThumbsUp} label="Liked videos" /></Link>
          <div className="h-px bg-zinc-200 dark:bg-zinc-800 my-3 mx-3" />
          <div className="px-3 py-2">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold">Playlists</h3>
              <Link to="/playlists" className="text-xs text-blue-600 hover:underline">View all</Link>
            </div>
            <Link to="/playlists" className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg transition-colors">
              <List size={18} className="text-zinc-500" />
              <span>Your Playlists</span>
            </Link>
          </div>
        </>
      ) : (
        <div className="px-4 py-4 text-sm text-zinc-500">
          Sign in to like videos, comment, and subscribe.
        </div>
      )}
    </div>
  </aside>
);

const AuthModal = ({ isOpen, onClose, onAuthSuccess }: { isOpen: boolean, onClose: () => void, onAuthSuccess: (user: UserData, token: string) => void }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
    const body = isLogin ? { email, password } : { username, email, password };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (res.ok) {
        onAuthSuccess(data.user, data.token);
        onClose();
      } else {
        setError(data.error || "Authentication failed");
      }
    } catch (err) {
      setError("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <motion.div 
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-xl font-bold">{isLogin ? "Sign in" : "Create account"}</h2>
          <button onClick={onClose} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full">
            <MoreVertical size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <p className="text-sm text-red-600 bg-red-50 dark:bg-red-900/20 p-3 rounded-lg">{error}</p>}
          {!isLogin && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-zinc-500 uppercase">Username</label>
              <input 
                type="text" 
                required
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          )}
          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-500 uppercase">Email</label>
            <input 
              type="email" 
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-zinc-500 uppercase">Password</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button 
            disabled={loading}
            className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            {loading ? "Please wait..." : (isLogin ? "Sign in" : "Create account")}
          </button>
          <p className="text-center text-sm text-zinc-500">
            {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
            <button type="button" onClick={() => setIsLogin(!isLogin)} className="text-blue-600 font-bold hover:underline">
              {isLogin ? "Sign up" : "Sign in"}
            </button>
          </p>
        </form>
      </motion.div>
    </div>
  );
};

// Pages
const HomePage = () => {
  const [videos, setVideos] = useState<VideoData[]>([]);
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const searchQuery = searchParams.get("q");

  useEffect(() => {
    fetch("/api/categories")
      .then(res => res.json())
      .then(data => setCategories(data));
  }, []);

  useEffect(() => {
    setLoading(true);
    let url = "/api/videos?";
    if (searchQuery) url += `q=${encodeURIComponent(searchQuery)}&`;
    if (selectedCategory) url += `category=${encodeURIComponent(selectedCategory)}&`;

    fetch(url)
      .then(res => res.json())
      .then(data => {
        setVideos(data);
        setLoading(false);
      });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="flex-1 flex flex-col">
      <div className="sticky top-14 bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md z-40 px-6 py-3 flex gap-3 overflow-x-auto no-scrollbar border-b border-zinc-200 dark:border-zinc-800">
        <button 
          onClick={() => setSelectedCategory(null)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${!selectedCategory ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900' : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700'}`}
        >
          All
        </button>
        {categories.map(cat => (
          <button 
            key={cat.id}
            onClick={() => setSelectedCategory(cat.name)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${selectedCategory === cat.name ? 'bg-zinc-900 dark:bg-white text-white dark:text-zinc-900' : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700'}`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
        {loading ? (
          [...Array(8)].map((_, i) => (
            <div key={i} className="animate-pulse flex flex-col gap-3">
              <div className="aspect-video bg-zinc-200 dark:bg-zinc-800 rounded-xl" />
              <div className="flex gap-3">
                <div className="w-9 h-9 rounded-full bg-zinc-200 dark:bg-zinc-800" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-3/4" />
                  <div className="h-3 bg-zinc-200 dark:bg-zinc-800 rounded w-1/2" />
                </div>
              </div>
            </div>
          ))
        ) : (
          videos.map(video => (
            <VideoCard key={video.id} video={video} />
          ))
        )}
        {!loading && videos.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center py-20 text-zinc-500">
            <PlaySquare size={64} className="mb-4 opacity-20" />
            <p className="text-lg font-medium">No videos found</p>
            {searchQuery && <p className="text-sm">Try searching for something else</p>}
            <Link to="/upload" className="mt-4 text-red-600 font-medium hover:underline">Upload your first video</Link>
          </div>
        )}
      </div>
    </div>
  );
};

const VideoPlayerPage = ({ user, token }: { user: UserData | null, token: string | null }) => {
  const { id } = useParams();
  const [video, setVideo] = useState<VideoData | null>(null);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [playlists, setPlaylists] = useState<PlaylistData[]>([]);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);

  useEffect(() => {
    fetch(`/api/videos/${id}`)
      .then(res => res.json())
      .then(data => {
        setVideo(data);
        setLoading(false);
      });

    if (user && token) {
      fetch("/api/playlists", {
        headers: { "Authorization": `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => setPlaylists(data));
    }
  }, [id, user, token]);

  const handleLike = async () => {
    if (!video || !token) return;
    const res = await fetch(`/api/videos/${id}/like`, { 
      method: "POST",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (res.ok) {
      const data = await res.json();
      setVideo({
        ...video,
        likes: data.unliked ? video.likes - 1 : video.likes + 1
      });
    }
  };

  const handleComment = async (e: React.FormEvent, parentId?: string) => {
    if (e) e.preventDefault();
    const content = parentId ? e as unknown as string : comment;
    if (!content.trim() || !video || !token) return;

    const res = await fetch(`/api/videos/${id}/comments`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ content, parent_comment_id: parentId })
    });

    if (res.ok) {
      const newComment = await res.json();
      if (parentId) {
        // Update nested comments
        const updateReplies = (comments: CommentData[]): CommentData[] => {
          return comments.map(c => {
            if (c.id === parentId) {
              return { ...c, replies: [newComment, ...(c.replies || [])] };
            }
            if (c.replies) {
              return { ...c, replies: updateReplies(c.replies) };
            }
            return c;
          });
        };
        setVideo({ ...video, comments: updateReplies(video.comments || []) });
      } else {
        setVideo({
          ...video,
          comments: [newComment, ...(video.comments || [])]
        });
        setComment("");
      }
    }
  };

  const handleCommentLike = async (commentId: string) => {
    if (!token) return alert("Please sign in to like comments");
    const res = await fetch(`/api/comments/${commentId}/like`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (res.ok) {
      const data = await res.json();
      const updateLikes = (comments: CommentData[]): CommentData[] => {
        return comments.map(c => {
          if (c.id === commentId) {
            return { ...c, likes: data.unliked ? c.likes - 1 : c.likes + 1 };
          }
          if (c.replies) {
            return { ...c, replies: updateLikes(c.replies) };
          }
          return c;
        });
      };
      setVideo({ ...video, comments: updateLikes(video.comments || []) });
    }
  };

  // Organize comments into threads
  const threadedComments = React.useMemo(() => {
    if (!video?.comments) return [];
    const commentMap = new Map<string, CommentData>();
    const roots: CommentData[] = [];

    video.comments.forEach(c => {
      commentMap.set(c.id, { ...c, replies: [] });
    });

    video.comments.forEach(c => {
      const comment = commentMap.get(c.id)!;
      if (c.parent_comment_id && commentMap.has(c.parent_comment_id)) {
        commentMap.get(c.parent_comment_id)!.replies!.push(comment);
      } else {
        roots.push(comment);
      }
    });

    return roots;
  }, [video?.comments]);

  const addToPlaylist = async (playlistId: string) => {
    if (!token) return;
    const res = await fetch(`/api/playlists/${playlistId}/videos`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ videoId: id })
    });
    if (res.ok) {
      alert("Added to playlist!");
      setShowPlaylistModal(false);
    } else {
      const data = await res.json();
      alert(data.error || "Failed to add to playlist");
    }
  };

  const formatDuration = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (!video) return <div className="p-6">Video not found</div>;

  return (
    <div className="flex-1 flex flex-col lg:flex-row gap-6 p-4 lg:p-6">
      <div className="flex-1 flex flex-col gap-4">
        <div className="aspect-video bg-black rounded-xl overflow-hidden shadow-2xl">
          <video 
            src={video.video_url} 
            controls 
            autoPlay
            className="w-full h-full"
          />
        </div>
        
        <div className="flex flex-col gap-4">
          <h1 className="text-xl font-bold">{video.title}</h1>
          
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img 
                src={video.author_avatar} 
                alt={video.author_name} 
                className="w-10 h-10 rounded-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="flex flex-col">
                <span className="font-semibold text-sm">{video.author_name}</span>
                <span className="text-xs text-zinc-500">1.2M subscribers</span>
              </div>
              <SubscribeButton channelId={video.user_id} token={token} />
            </div>
            
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
                <button 
                  onClick={handleLike}
                  className="flex items-center gap-2 px-4 py-2 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors border-r border-zinc-300 dark:border-zinc-700"
                >
                  <ThumbsUp size={18} />
                  <span className="text-sm font-medium">{video.likes}</span>
                </button>
                <button className="px-4 py-2 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors">
                  <ThumbsUp size={18} className="rotate-180" />
                </button>
              </div>
              <button 
                onClick={() => user ? setShowPlaylistModal(true) : alert("Please sign in to add to playlist")}
                className="flex items-center gap-2 px-4 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
              >
                <PlaySquare size={18} />
                <span className="text-sm font-medium">Save</span>
              </button>
              <button className="flex items-center gap-2 px-4 py-2 bg-zinc-100 dark:bg-zinc-800 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors">
                <Share2 size={18} />
                <span className="text-sm font-medium">Share</span>
              </button>
              <button className="p-2 bg-zinc-100 dark:bg-zinc-800 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors">
                <MoreVertical size={18} />
              </button>
            </div>
          </div>
          
          <div className="bg-zinc-100 dark:bg-zinc-800 rounded-xl p-3 text-sm">
            <div className="flex gap-2 font-bold mb-1">
              <span>{video.views.toLocaleString()} views</span>
              <span>{new Date(video.created_at).toLocaleDateString()}</span>
              <span>• {formatDuration(video.duration)}</span>
            </div>
            <p className="whitespace-pre-wrap mb-4">{video.description}</p>
            
            <div className="flex flex-wrap gap-2 mb-2">
              {video.categories?.map(cat => (
                <span key={cat.id} className="px-2 py-1 bg-zinc-200 dark:bg-zinc-700 rounded-md text-[10px] font-bold uppercase tracking-wider">
                  {cat.name}
                </span>
              ))}
            </div>
            
            <div className="flex flex-wrap gap-2">
              {video.tags?.map(tag => (
                <span key={tag.id} className="text-blue-600 dark:text-blue-400 font-medium">
                  #{tag.name}
                </span>
              ))}
            </div>
          </div>
          
          <div className="mt-6">
            <h3 className="text-lg font-bold mb-6">{(video.comments?.length || 0)} Comments</h3>
            
            {user ? (
              <form onSubmit={handleComment} className="flex gap-4 mb-8">
                <img src={user.avatar_url} alt="User" className="w-10 h-10 rounded-full" referrerPolicy="no-referrer" />
                <div className="flex-1 flex flex-col gap-2">
                  <input 
                    type="text" 
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Add a comment..." 
                    className="w-full bg-transparent border-b border-zinc-300 dark:border-zinc-700 focus:border-zinc-900 dark:focus:border-white transition-colors py-1 outline-none"
                  />
                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setComment("")} className="px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full">Cancel</button>
                    <button 
                      disabled={!comment.trim()}
                      className="px-4 py-2 bg-blue-600 text-white rounded-full text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Comment
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <p className="mb-8 text-sm text-zinc-500">Sign in to leave a comment</p>
            )}
            
            <div className="flex flex-col gap-6">
              {threadedComments.map(comment => (
                <CommentItem 
                  key={comment.id} 
                  comment={comment} 
                  onReply={(content) => handleComment(null as any, comment.id)} 
                  onLike={handleCommentLike}
                  token={token}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
      
      <div className="lg:w-[400px] flex flex-col gap-4">
        <h3 className="font-bold text-sm mb-2">Up next</h3>
        <RelatedVideos currentVideoId={id || ""} />
      </div>

      <AnimatePresence>
        {showPlaylistModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl p-6"
            >
              <h3 className="text-lg font-bold mb-4">Save to playlist</h3>
              <div className="flex flex-col gap-2 max-h-60 overflow-y-auto mb-4">
                {playlists.length === 0 && <p className="text-sm text-zinc-500">No playlists found</p>}
                {playlists.map(p => (
                  <button 
                    key={p.id}
                    onClick={() => addToPlaylist(p.id)}
                    className="flex items-center gap-3 p-3 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-colors text-left"
                  >
                    <PlaySquare size={20} className="text-zinc-400" />
                    <span className="text-sm font-medium">{p.name}</span>
                  </button>
                ))}
              </div>
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowPlaylistModal(false)} className="px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full">Close</button>
                <Link to="/playlists" className="px-4 py-2 bg-blue-600 text-white rounded-full text-sm font-medium">Create new</Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const RelatedVideos = ({ currentVideoId }: { currentVideoId: string }) => {
  const [videos, setVideos] = useState<VideoData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/videos")
      .then(res => res.json())
      .then(data => {
        setVideos(data.filter((v: VideoData) => v.id !== currentVideoId).slice(0, 8));
        setLoading(false);
      });
  }, [currentVideoId]);

  if (loading) return <div className="space-y-4">{[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-zinc-100 dark:bg-zinc-800 rounded-lg animate-pulse" />)}</div>;

  return (
    <div className="flex flex-col gap-4">
      {videos.map(video => (
        <Link key={video.id} to={`/watch/${video.id}`} className="flex gap-2 group cursor-pointer">
          <div className="w-40 aspect-video rounded-lg overflow-hidden bg-zinc-200 dark:bg-zinc-800 flex-shrink-0 relative">
            <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
            <div className="absolute bottom-1 right-1 px-1 py-0.5 bg-black/80 text-white text-[8px] font-medium rounded">
              {Math.floor(video.duration / 60)}:{Math.floor(video.duration % 60).toString().padStart(2, '0')}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <h4 className="text-sm font-semibold line-clamp-2 leading-tight group-hover:text-red-600 transition-colors">
              {video.title}
            </h4>
            <p className="text-xs text-zinc-500">{video.author_name}</p>
            <p className="text-xs text-zinc-500">{video.views.toLocaleString()} views</p>
          </div>
        </Link>
      ))}
    </div>
  );
};

const UploadPage = ({ token }: { token: string | null }) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [categories, setCategories] = useState<CategoryData[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [duration, setDuration] = useState(0);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetch("/api/categories")
      .then(res => res.json())
      .then(data => setCategories(data));
  }, []);

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setVideoFile(file);
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src);
        setDuration(video.duration);
      };
      video.src = URL.createObjectURL(file);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!videoFile || !thumbnailFile || !title || !token) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("duration", duration.toString());
    formData.append("video", videoFile);
    formData.append("thumbnail", thumbnailFile);
    formData.append("categories", JSON.stringify(selectedCategories));
    formData.append("tags", JSON.stringify(tags.split(",").map(t => t.trim()).filter(t => t)));

    try {
      const res = await fetch("/api/videos", {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` },
        body: formData
      });
      if (res.ok) {
        const data = await res.json();
        navigate(`/watch/${data.id}`);
      }
    } catch (error) {
      console.error("Upload failed", error);
    } finally {
      setUploading(false);
    }
  };

  const toggleCategory = (id: string) => {
    setSelectedCategories(prev => 
      prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]
    );
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-4xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-xl overflow-hidden"
      >
        <div className="p-6 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-xl font-bold">Upload video</h2>
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full">
            <MoreVertical size={20} />
          </button>
        </div>
        
        <form onSubmit={handleUpload} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Title (required)</label>
                <input 
                  type="text" 
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Add a title that describes your video"
                  className="w-full bg-transparent border border-zinc-300 dark:border-zinc-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Description</label>
                <textarea 
                  rows={4}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Tell viewers about your video"
                  className="w-full bg-transparent border border-zinc-300 dark:border-zinc-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Tags (comma separated)</label>
                <input 
                  type="text" 
                  value={tags}
                  onChange={e => setTags(e.target.value)}
                  placeholder="gaming, tutorial, fun"
                  className="w-full bg-transparent border border-zinc-300 dark:border-zinc-700 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Categories</label>
                <div className="flex flex-wrap gap-2">
                  {categories.map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${selectedCategories.includes(cat.id) ? 'bg-blue-600 text-white' : 'bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700'}`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Video File</label>
                <div className="relative border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-xl p-8 flex flex-col items-center justify-center gap-2 hover:border-blue-500 transition-colors cursor-pointer group">
                  <input 
                    type="file" 
                    accept="video/*" 
                    required
                    onChange={handleVideoChange}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center group-hover:bg-blue-50 dark:group-hover:bg-blue-900/20 transition-colors">
                    <UploadIcon size={24} className="text-zinc-500 group-hover:text-blue-500" />
                  </div>
                  <p className="text-sm font-medium">{videoFile ? videoFile.name : "Select video file"}</p>
                  <p className="text-xs text-zinc-500">MP4, WebM, or OGG</p>
                </div>
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium">Thumbnail</label>
                <div className="relative border-2 border-dashed border-zinc-300 dark:border-zinc-700 rounded-xl p-8 flex flex-col items-center justify-center gap-2 hover:border-blue-500 transition-colors cursor-pointer group">
                  <input 
                    type="file" 
                    accept="image/*" 
                    required
                    onChange={e => setThumbnailFile(e.target.files?.[0] || null)}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <div className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center group-hover:bg-blue-50 dark:group-hover:bg-blue-900/20 transition-colors">
                    <PlaySquare size={24} className="text-zinc-500 group-hover:text-blue-500" />
                  </div>
                  <p className="text-sm font-medium">{thumbnailFile ? thumbnailFile.name : "Select thumbnail"}</p>
                  <p className="text-xs text-zinc-500">JPG, PNG, or WebP</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex justify-end gap-3 pt-6 border-t border-zinc-200 dark:border-zinc-800">
            <button 
              type="button" 
              onClick={() => navigate(-1)}
              className="px-6 py-2 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full"
            >
              Cancel
            </button>
            <button 
              type="submit"
              disabled={uploading || !videoFile || !thumbnailFile || !title}
              className="px-8 py-2 bg-blue-600 text-white rounded-full text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {uploading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Uploading...
                </>
              ) : "Publish"}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

const PlaylistsPage = ({ token }: { token: string | null }) => {
  const [playlists, setPlaylists] = useState<PlaylistData[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    if (token) {
      fetch("/api/playlists", {
        headers: { "Authorization": `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          setPlaylists(data);
          setLoading(false);
        });
    }
  }, [token]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !token) return;

    const res = await fetch("/api/playlists", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ name, description })
    });

    if (res.ok) {
      const newPlaylist = await res.json();
      setPlaylists([newPlaylist, ...playlists]);
      setName("");
      setDescription("");
      setShowCreate(false);
    }
  };

  if (!token) return <div className="p-6">Please sign in to view your playlists</div>;
  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">Your Playlists</h1>
        <button 
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-full text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          <Plus size={18} />
          Create Playlist
        </button>
      </div>

      <AnimatePresence>
        {showCreate && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl p-6"
            >
              <h2 className="text-xl font-bold mb-4">New Playlist</h2>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-500 uppercase">Name</label>
                  <input 
                    type="text" 
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-500 uppercase">Description</label>
                  <textarea 
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg px-4 py-2 outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    rows={3}
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-full">Cancel</button>
                  <button type="submit" className="px-6 py-2 bg-blue-600 text-white rounded-full text-sm font-medium">Create</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {playlists.map(p => (
          <Link key={p.id} to={`/playlists/${p.id}`} className="group flex flex-col gap-3">
            <div className="relative aspect-video rounded-xl overflow-hidden bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center">
              <PlaySquare size={48} className="text-zinc-400 group-hover:scale-110 transition-transform" />
              <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors" />
              <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/80 text-white text-[10px] font-bold rounded">
                PLAYLIST
              </div>
            </div>
            <div>
              <h3 className="font-bold text-sm line-clamp-1">{p.name}</h3>
              <p className="text-xs text-zinc-500 mt-1">View full playlist</p>
            </div>
          </Link>
        ))}
      </div>

      {playlists.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
          <List size={64} className="mb-4 opacity-20" />
          <p className="text-lg font-medium">No playlists yet</p>
          <button onClick={() => setShowCreate(true)} className="mt-4 text-blue-600 font-medium hover:underline">Create your first playlist</button>
        </div>
      )}
    </div>
  );
};

const PlaylistDetailPage = ({ token }: { token: string | null }) => {
  const { id } = useParams();
  const [playlist, setPlaylist] = useState<PlaylistData | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (token && id) {
      fetch(`/api/playlists/${id}`, {
        headers: { "Authorization": `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          setPlaylist(data);
          setLoading(false);
        });
    }
  }, [id, token]);

  const removeVideo = async (videoId: string) => {
    if (!token || !playlist) return;
    const res = await fetch(`/api/playlists/${id}/videos/${videoId}`, {
      method: "DELETE",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (res.ok) {
      setPlaylist({
        ...playlist,
        videos: playlist.videos?.filter(v => v.id !== videoId)
      });
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (!playlist) return <div className="p-6">Playlist not found</div>;

  return (
    <div className="flex flex-col lg:flex-row gap-8 p-6 max-w-7xl mx-auto">
      <div className="lg:w-80 flex flex-col gap-6">
        <div className="aspect-video rounded-2xl bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center overflow-hidden relative shadow-xl">
          {playlist.videos && playlist.videos.length > 0 ? (
            <img src={playlist.videos[0].thumbnail_url} alt="Cover" className="w-full h-full object-cover blur-sm opacity-50" />
          ) : null}
          <PlaySquare size={64} className="text-zinc-400 relative z-10" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-4 left-4 text-white">
            <p className="text-xs font-bold uppercase tracking-wider">Playlist</p>
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold">{playlist.name}</h1>
          <p className="text-sm text-zinc-500">{playlist.description || "No description"}</p>
          <div className="flex items-center gap-2 text-xs text-zinc-400 mt-2">
            <span>{playlist.videos?.length || 0} videos</span>
            <span>•</span>
            <span>Updated {new Date(playlist.created_at).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col gap-4">
        {playlist.videos?.map((video, index) => (
          <div key={video.id} className="flex gap-4 group">
            <span className="w-4 flex items-center justify-center text-xs text-zinc-400 font-medium">{index + 1}</span>
            <Link to={`/watch/${video.id}`} className="flex-1 flex gap-4">
              <div className="w-40 aspect-video rounded-lg overflow-hidden bg-zinc-200 dark:bg-zinc-800 flex-shrink-0">
                <img src={video.thumbnail_url} alt={video.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              </div>
              <div className="flex flex-col gap-1">
                <h3 className="text-sm font-bold line-clamp-2 leading-tight group-hover:text-red-600 transition-colors">{video.title}</h3>
                <p className="text-xs text-zinc-500">{video.author_name}</p>
              </div>
            </Link>
            <button 
              onClick={() => removeVideo(video.id)}
              className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 text-zinc-400 hover:text-red-600 rounded-full self-center transition-colors"
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
        {playlist.videos?.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
            <PlaySquare size={48} className="mb-4 opacity-20" />
            <p className="text-sm font-medium">This playlist has no videos yet</p>
            <Link to="/" className="mt-4 text-blue-600 text-sm font-medium hover:underline">Explore videos</Link>
          </div>
        )}
      </div>
    </div>
  );
};

const YourVideosPage = ({ token }: { token: string | null }) => {
  const [videos, setVideos] = useState<VideoData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetch("/api/videos/me", {
        headers: { "Authorization": `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          setVideos(data);
          setLoading(false);
        });
    }
  }, [token]);

  if (!token) return <div className="p-6">Please sign in to view your videos</div>;
  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-8">Your Videos</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
        {videos.map(video => (
          <VideoCard key={video.id} video={video} />
        ))}
      </div>
      {videos.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
          <PlaySquare size={64} className="mb-4 opacity-20" />
          <p className="text-lg font-medium">No videos uploaded yet</p>
          <Link to="/upload" className="mt-4 text-blue-600 font-medium hover:underline">Upload your first video</Link>
        </div>
      )}
    </div>
  );
};

const LikedVideosPage = ({ token }: { token: string | null }) => {
  const [videos, setVideos] = useState<VideoData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetch("/api/videos/liked", {
        headers: { "Authorization": `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          setVideos(data);
          setLoading(false);
        });
    }
  }, [token]);

  if (!token) return <div className="p-6">Please sign in to view your liked videos</div>;
  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-8">Liked Videos</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
        {videos.map(video => (
          <VideoCard key={video.id} video={video} />
        ))}
      </div>
      {videos.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-zinc-500">
          <ThumbsUp size={64} className="mb-4 opacity-20" />
          <p className="text-lg font-medium">No liked videos yet</p>
          <Link to="/" className="mt-4 text-blue-600 font-medium hover:underline">Explore videos</Link>
        </div>
      )}
    </div>
  );
};

const SubscriptionsPage = ({ token }: { token: string | null }) => {
  const [videos, setVideos] = useState<VideoData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetch("/api/subscriptions/videos", {
        headers: { "Authorization": `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          setVideos(data);
          setLoading(false);
        });
    }
  }, [token]);

  if (!token) return <div className="p-6">Please sign in to see your subscriptions</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Subscriptions</h1>
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="animate-pulse flex flex-col gap-3">
              <div className="aspect-video bg-zinc-200 dark:bg-zinc-800 rounded-xl" />
              <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-3/4" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-8">
          {videos.map(video => (
            <VideoCard key={video.id} video={video} />
          ))}
          {videos.length === 0 && (
            <div className="col-span-full text-center py-20 text-zinc-500">
              No new videos from your subscriptions
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const AdminDashboard = ({ user, token }: { user: UserData | null, token: string | null }) => {
  const [videos, setVideos] = useState<VideoData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token && user?.role === 'admin') {
      fetch("/api/videos?status=pending", {
        headers: { "Authorization": `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          setVideos(data);
          setLoading(false);
        });
    }
  }, [token, user]);

  const updateStatus = async (videoId: string, status: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/videos/${videoId}/status`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({ status })
    });
    if (res.ok) {
      setVideos(videos.filter(v => v.id !== videoId));
    }
  };

  if (user?.role !== 'admin') return <div className="p-6">Access Denied</div>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Admin Moderation</h1>
      <div className="flex flex-col gap-4">
        {loading ? (
          <div>Loading...</div>
        ) : (
          videos.map(video => (
            <div key={video.id} className="flex gap-4 p-4 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800">
              <img src={video.thumbnail_url} alt={video.title} className="w-40 aspect-video object-cover rounded-lg" />
              <div className="flex-1 flex flex-col gap-1">
                <h3 className="font-bold">{video.title}</h3>
                <p className="text-sm text-zinc-500 line-clamp-2">{video.description}</p>
                <div className="flex gap-2 mt-auto">
                  <button 
                    onClick={() => updateStatus(video.id, 'approved')}
                    className="px-4 py-1.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700"
                  >
                    Approve
                  </button>
                  <button 
                    onClick={() => updateStatus(video.id, 'rejected')}
                    className="px-4 py-1.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700"
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
        {!loading && videos.length === 0 && (
          <div className="text-center py-20 text-zinc-500">
            No videos pending moderation
          </div>
        )}
      </div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<UserData | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    if (token) {
      fetch("/api/auth/me", {
        headers: { "Authorization": `Bearer ${token}` }
      })
        .then(res => {
          if (res.ok) return res.json();
          throw new Error("Invalid token");
        })
        .then(data => setUser(data))
        .catch(() => {
          setToken(null);
          localStorage.removeItem("token");
        });
    }
  }, [token]);

  const handleAuthSuccess = (userData: UserData, userToken: string) => {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem("token", userToken);
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("token");
  };

  return (
    <Router>
      <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 font-sans">
        <Navbar user={user} token={token} onAuthClick={() => setIsAuthModalOpen(true)} onLogout={handleLogout} />
        <div className="flex pt-14">
          <Sidebar user={user} />
          <main className="flex-1 lg:ml-60 min-h-[calc(100vh-3.5rem)]">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/watch/:id" element={<VideoPlayerPage user={user} token={token} />} />
              <Route path="/subscriptions" element={<SubscriptionsPage token={token} />} />
              <Route path="/admin" element={<AdminDashboard user={user} token={token} />} />
              <Route path="/upload" element={<UploadPage token={token} />} />
              <Route path="/videos/me" element={<YourVideosPage token={token} />} />
              <Route path="/videos/liked" element={<LikedVideosPage token={token} />} />
              <Route path="/playlists" element={<PlaylistsPage token={token} />} />
              <Route path="/playlists/:id" element={<PlaylistDetailPage token={token} />} />
            </Routes>
          </main>
        </div>
        <AuthModal 
          isOpen={isAuthModalOpen} 
          onClose={() => setIsAuthModalOpen(false)} 
          onAuthSuccess={handleAuthSuccess} 
        />
      </div>
    </Router>
  );
}
