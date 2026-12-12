/**
 * Blog editor preview (2026-12-12). Used by BOTH copies of the editor:
 * admin/index.html (the hub) and admin/blog/index.html.
 *
 * PREVIEW opens the real post page (blog/post.html at /blog/_preview) on
 * what's in the editor now, saved or not. The draft goes through this
 * browser's storage, and the open preview follows later edits. Nothing is
 * saved or published. The storage key is shared with blog/post.html.
 *
 * Load it after the editor's markup and before the page's own script, which
 * calls setUser / editing / close / changed, and showMessage()s for it.
 */
const BlogPreview = (() => {
    const KEY = 'oi_blogPreview_v1';
    let user = null;         // the logged-in admin: a new post's author
    let post = null;         // the saved post being edited; null for a new one
    let previewing = false;
    let timer = null;

    const value = (id) => document.getElementById(id).value;

    // A saved post keeps its own author, unless that was the override just
    // taken off.
    function author() {
        const override = value('postAuthor');
        if (override) return { display_name: override };
        return (post && !post.author_display_override && post.author) || user;
    }

    // The post as the API would give it once saved and published.
    function write() {
        const tags = value('postTags');
        const draft = {
            title: value('postTitle').trim(),
            content: value('postContent').trim(),
            featured_image: value('postImage') || null,
            tags: tags ? tags.split(',') : [],
            author: author(),
            // Like the API's times: UTC, with no "Z".
            published_at: (post && post.published_at) || new Date().toISOString().slice(0, -1),
        };
        try {
            localStorage.setItem(KEY, JSON.stringify(draft));
            return true;
        } catch (e) {
            return false;
        }
    }

    function open() {
        if (!write()) {
            showMessage('Could not hand the draft to the preview (browser storage is blocked or full)', 'error');
            return;
        }
        previewing = true;
        const tab = window.open('/blog/_preview', 'oi-blog-preview');
        if (tab) tab.focus();
        else showMessage('The browser blocked the preview tab: allow pop-ups for this site', 'error');
    }

    function changed() {
        if (!previewing) return;
        clearTimeout(timer);
        timer = setTimeout(write, 500);
    }

    function close() {
        clearTimeout(timer);
        previewing = false;
        try { localStorage.removeItem(KEY); } catch (e) {}
    }

    ['input', 'change'].forEach((type) => document.getElementById('editor').addEventListener(type, changed));

    return {
        open, changed, close,
        setUser: (u) => { user = u; },
        /** The editor opened on a saved post, or on a new one (null). */
        editing: (p) => { close(); post = p || null; },
    };
})();
