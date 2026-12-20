const configuredApiUrl =
  typeof window.BLOGSPACE_API_URL === "string"
    ? window.BLOGSPACE_API_URL.trim()
    : "";

let API_BASE_URL = "";

try {
  if (!configuredApiUrl) {
    throw new Error("BLOGSPACE_API_URL is missing.");
  }

  const parsedApiUrl = new URL(configuredApiUrl);

  if (!["http:", "https:"].includes(parsedApiUrl.protocol)) {
    throw new Error("BLOGSPACE_API_URL must use http or https.");
  }

  if (parsedApiUrl.username || parsedApiUrl.password) {
    throw new Error("BLOGSPACE_API_URL must not include credentials.");
  }

  API_BASE_URL = parsedApiUrl.toString().replace(/\/$/, "");
} catch (error) {
  console.error(
    "BlogSpace API configuration error:",
    error instanceof Error ? error.message : "Invalid BLOGSPACE_API_URL."
  );
}

document.documentElement.classList.add("js");

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    document.body.classList.add("page-ready");
  });
});

/* ===== BlogSpace Home page: published articles ===== */

const homeMenuToggle = document.querySelector(".home-menu-toggle");
const homeNavigation = document.getElementById("homeNavigation");

if (homeMenuToggle && homeNavigation) {
  homeMenuToggle.addEventListener("click", () => {
    const isOpen = homeNavigation.classList.toggle("open");
    homeMenuToggle.setAttribute("aria-expanded", String(isOpen));
    homeMenuToggle.setAttribute(
      "aria-label",
      isOpen ? "Close navigation" : "Open navigation"
    );
  });

  homeNavigation.addEventListener("click", event => {
    if (event.target.closest("a")) {
      homeNavigation.classList.remove("open");
      homeMenuToggle.setAttribute("aria-expanded", "false");
      homeMenuToggle.setAttribute("aria-label", "Open navigation");
    }
  });
}

const homeBlogList = document.getElementById("blogList");

if (homeBlogList) {
  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const homeMessage = document.getElementById("homeMessage");
  const articleDialog = document.getElementById("articleDialog");
  const articlePreviewContent = document.getElementById(
    "articlePreviewContent"
  );
  const closeArticleButton = document.getElementById("closeArticle");

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  async function readPublishedPosts(search = "", category = "all") {
    try {
      const params = new URLSearchParams();

      if (search) params.set("search", search);
      if (category && category !== "all") params.set("category", category);

      const query = params.toString();
      const response = await fetch(
        `${API_BASE_URL}/api/blogs${query ? `?${query}` : ""}`
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load published blogs.");
      }

      return Array.isArray(data.blogs) ? data.blogs : [];
    } catch (error) {
      console.error("Unable to load published blogs:", error);
      return null;
    }
  }

  function getSafeCoverUrl(value) {
    if (!value) return "";

    try {
      const url = new URL(value);

      if (url.protocol === "https:" || url.protocol === "http:") {
        return url.href;
      }
    } catch {
      // Ignore invalid optional cover URLs.
    }

    return "";
  }

  function getExcerpt(content, maxLength = 150) {
    const text = String(content || "").trim();

    if (text.length <= maxLength) return text;

    return text.slice(0, maxLength).trimEnd() + "...";
  }

  function getAuthorName(post) {
    return post.author?.name || "BlogSpace Writer";
  }

  function formatPublishedDate(post) {
    const date = new Date(post.createdAt);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }

  async function renderPublishedPosts() {
    const query = searchInput.value.trim();
    const category = categoryFilter.value;
    homeBlogList.innerHTML = '<p>Loading published stories...</p>';
    const posts = await readPublishedPosts(query, category);

    if (posts === null) {
      homeBlogList.replaceChildren();

      const error = document.createElement("p");
      error.textContent = "Unable to load stories. Please refresh and try again.";
      homeBlogList.append(error);
      return;
    }

    const filteredPosts = posts;

    homeBlogList.replaceChildren();

    if (filteredPosts.length === 0) {
      const empty = document.createElement("div");
      empty.className = "home-empty-state";

      const title = document.createElement("h3");
      title.textContent = posts.length === 0
        ? "Your next great story starts here."
        : "No stories found.";

      const description = document.createElement("p");
      description.textContent = posts.length === 0
        ? "Published community stories will appear here. Sign in and publish your first blog!"
        : "Try another search or choose a different category.";

      empty.append(title, description);
      homeBlogList.append(empty);
      return;
    }

    filteredPosts.forEach(post => {
      const card = document.createElement("article");
      card.className = "blog-card home-blog-card";

      const coverUrl = getSafeCoverUrl(post.cover);

      if (coverUrl) {
        const image = document.createElement("img");
        image.className = "blog-cover";
        image.src = coverUrl;
        image.alt = `Cover for ${post.title}`;
        image.loading = "lazy";

        image.addEventListener("error", () => {
          image.remove();
        });

        card.append(image);
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "blog-cover-placeholder";
        placeholder.setAttribute("aria-hidden", "true");
        placeholder.textContent = "BlogSpace";
        card.append(placeholder);
      }

      const body = document.createElement("div");
      body.className = "blog-card-body";

      const categoryBadge = document.createElement("span");
      categoryBadge.className = "blog-category";
      categoryBadge.textContent = post.category || "Other";

      const heading = document.createElement("h3");
      heading.textContent = post.title;

      const excerpt = document.createElement("p");
      excerpt.className = "blog-excerpt";
      excerpt.textContent = getExcerpt(post.content);

      const meta = document.createElement("div");
      meta.className = "blog-meta";
      const publicationDate = formatPublishedDate(post);
      meta.textContent = publicationDate
        ? `By ${getAuthorName(post)} · ${publicationDate}`
        : `By ${getAuthorName(post)}`;

      const readButton = document.createElement("button");
      readButton.type = "button";
      readButton.className = "read-article-button";
      readButton.innerHTML =
        'Read article <span class="read-arrow" aria-hidden="true">→</span>';

      readButton.addEventListener("click", () => {
        window.location.href =
          `blog-details.html?id=${encodeURIComponent(post._id)}`;
      });

      body.append(categoryBadge, heading, excerpt, meta, readButton);
      card.append(body);
      homeBlogList.append(card);
    });
  }

  function openArticle(post) {
    articlePreviewContent.replaceChildren();

    const coverUrl = getSafeCoverUrl(post.cover);

    if (coverUrl) {
      const image = document.createElement("img");
      image.className = "article-cover";
      image.src = coverUrl;
      image.alt = `Cover for ${post.title}`;
      image.addEventListener("error", () => image.remove());
      articlePreviewContent.append(image);
    }

    const category = document.createElement("p");
    category.className = "eyebrow";
    category.textContent = post.category || "Other";

    const title = document.createElement("h2");
    title.className = "article-title";
    title.textContent = post.title;

    const author = document.createElement("p");
    author.className = "article-author";
    author.textContent = `Written by ${getAuthorName(post)}`;

    const content = document.createElement("div");
    content.className = "article-body";

    // Display as plain text, never execute article content as HTML.
    content.textContent = post.content;

    articlePreviewContent.append(category, title, author, content);

    if (typeof articleDialog.showModal === "function") {
      articleDialog.showModal();
    }
  }

  let searchTimer;
  searchInput.addEventListener("input", () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(renderPublishedPosts, 250);
  });
  categoryFilter.addEventListener("change", renderPublishedPosts);

  closeArticleButton.addEventListener("click", () => {
    articleDialog.close();
  });

  articleDialog.addEventListener("click", event => {
    if (event.target === articleDialog) {
      articleDialog.close();
    }
  });

  renderPublishedPosts();
}


/* ===== Registration page functionality ===== */

// Show or hide password fields
document.querySelectorAll("[data-toggle-password]").forEach(button => {
  button.addEventListener("click", () => {
    const fieldId = button.dataset.togglePassword;
    const passwordInput = document.getElementById(fieldId);

    if (!passwordInput) return;

    const isHidden = passwordInput.type === "password";

    passwordInput.type = isHidden ? "text" : "password";
    button.textContent = isHidden ? "Hide" : "Show";
    button.setAttribute(
      "aria-label",
      isHidden ? "Hide password" : "Show password"
    );
  });
});

/* ===== Registration using Backend API ===== */

const registerForm = document.getElementById("registerForm");

if (registerForm) {
  const message = document.getElementById("registerMessage");
  const passwordInput = document.getElementById("registerPassword");
  const confirmInput = document.getElementById("confirmPassword");
  const submitButton = registerForm.querySelector(
    'button[type="submit"]'
  );

  function showRegisterMessage(text, type) {
    message.textContent = text;
    message.className = `form-message ${type}`;
  }

  confirmInput.addEventListener("input", () => {
    if (!confirmInput.value) {
      showRegisterMessage("", "");
    } else if (passwordInput.value !== confirmInput.value) {
      showRegisterMessage("Passwords do not match.", "error");
    } else {
      showRegisterMessage("Passwords match.", "success");
    }
  });

  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("fullName").value.trim();
    const email = document.getElementById("registerEmail")
      .value.trim().toLowerCase();
    const password = passwordInput.value;

    if (!registerForm.reportValidity()) return;

    if (password.length < 8) {
      showRegisterMessage(
        "Password must contain at least 8 characters.",
        "error"
      );
      return;
    }

    if (password !== confirmInput.value) {
      showRegisterMessage("Passwords do not match.", "error");
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Creating account...";

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/auth/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ name, email, password })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      showRegisterMessage(
        "Account created successfully! You can now log in.",
        "success"
      );

      registerForm.reset();

    } catch (error) {
      console.error("Registration error:", error);
      showRegisterMessage(error.message, "error");

    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Create Account →";
    }
  });
}

/* ===== Login using Backend API ===== */

const loginForm = document.getElementById("loginForm");

if (loginForm) {
  const loginMessage = document.getElementById("loginMessage");
  const loginButton = loginForm.querySelector(
    'button[type="submit"]'
  );

  function showLoginMessage(text, type) {
    loginMessage.textContent = text;
    loginMessage.className = `form-message ${type}`;
  }

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!loginForm.reportValidity()) return;

    const email = document.getElementById("loginEmail")
      .value.trim().toLowerCase();

    const password = document.getElementById("loginPassword").value;

    loginButton.disabled = true;
    loginButton.textContent = "Verifying...";

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/auth/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ email, password })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Invalid email or password.");
      }

      // Save the backend token and user details
      localStorage.setItem("blogspace_token", data.token);

      showLoginMessage("Login successful!", "success");

      window.location.href = "dashboard.html";

    } catch (error) {
      console.error("Login error:", error);
      showLoginMessage(error.message, "error");

    } finally {
      loginButton.disabled = false;
      loginButton.textContent = "Log In →";
    }
  });
}

/* ===== BlogSpace Dashboard functionality ===== */

const dashboardPage = document.querySelector(".dashboard-page");

if (dashboardPage) {
  const token = localStorage.getItem("blogspace_token");
  const dashboardMenuToggle = document.getElementById("dashboardMenuToggle");
  const dashboardMobileNavigation =
    document.getElementById("dashboardMobileNavigation");
  const dashboardMobileBackdrop =
    document.getElementById("dashboardMobileBackdrop");

  function closeDashboardMenu() {
    if (!dashboardMobileNavigation || !dashboardMenuToggle) return;
    dashboardMobileNavigation.classList.remove("open");
    dashboardMobileBackdrop?.classList.remove("open");
    dashboardPage.classList.remove("dashboard-menu-open");
    dashboardMenuToggle.setAttribute("aria-expanded", "false");
    dashboardMenuToggle.setAttribute(
      "aria-label",
      "Open dashboard navigation"
    );
    document.body.classList.remove("dashboard-menu-open");
  }

  if (dashboardMenuToggle && dashboardMobileNavigation) {
    dashboardMenuToggle.addEventListener("click", () => {
      const isOpen =
        !dashboardMobileNavigation.classList.contains("open");

      dashboardMobileNavigation.classList.toggle("open", isOpen);
      dashboardMobileBackdrop?.classList.toggle("open", isOpen);
      dashboardPage.classList.toggle("dashboard-menu-open", isOpen);
      document.body.classList.toggle("dashboard-menu-open", isOpen);
      dashboardMenuToggle.setAttribute("aria-expanded", String(isOpen));
      dashboardMenuToggle.setAttribute(
        "aria-label",
        isOpen
          ? "Close dashboard navigation"
          : "Open dashboard navigation"
      );
    });

    dashboardMobileNavigation
      .querySelectorAll("[data-dashboard-menu-link]")
      .forEach(link => {
        link.addEventListener("click", closeDashboardMenu);
      });

    dashboardMobileBackdrop?.addEventListener("click", closeDashboardMenu);

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        closeDashboardMenu();
        dashboardMenuToggle.focus();
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 650) {
        closeDashboardMenu();
      }
    });
  }

  if (!token) {
    window.location.replace("login.html");
  } else {
    initializeDashboard();
  }

  async function initializeDashboard() {
    const welcomeName = document.getElementById("welcomeName");
    const sidebarUserName = document.getElementById("sidebarUserName");
    const sidebarAvatar = document.getElementById("sidebarAvatar");
    const postsTableBody = document.getElementById("postsTableBody");
    const dashboardMessage = document.getElementById("dashboardMessage");

    function showDashboardMessage(text, type) {
      dashboardMessage.textContent = text;
      dashboardMessage.className = `form-message ${type}`;
    }

    function escapeHTML(value) {
      return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[char]);
    }

    async function loadDashboardPosts() {
      postsTableBody.innerHTML = '<tr><td colspan="4" class="empty-state">Loading your posts...</td></tr>';

      try {
        const response = await fetch(`${API_BASE_URL}/api/blogs/my`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load your posts.");
        }

        const posts = Array.isArray(data.blogs) ? data.blogs : [];
        const published = posts.filter(post => post.status === "published").length;
        const drafts = posts.filter(post => post.status === "draft").length;

        document.getElementById("totalPosts").textContent = posts.length;
        document.getElementById("publishedPosts").textContent = published;
        document.getElementById("draftPosts").textContent = drafts;

        if (posts.length === 0) {
          postsTableBody.innerHTML = '<tr><td colspan="4" class="empty-state">You haven\'t created any blog posts yet.<br><br><a href="create-blog.html" class="text-link">Create your first blog →</a></td></tr>';
          return;
        }

        postsTableBody.innerHTML = posts.map(post => {
          const status = post.status === "published" ? "published" : "draft";
          return `<tr>
            <td class="post-title-cell">${escapeHTML(post.title)}</td>
            <td data-mobile-label="Category: ">${escapeHTML(post.category || "General")}</td>
            <td data-mobile-label="Status: "><span class="status-badge status-${status}">${status === "published" ? "Published" : "Draft"}</span></td>
            <td data-mobile-label="Actions: "><div class="post-actions">
              <button type="button" class="post-action edit-action" data-edit-post="${escapeHTML(post._id)}">Edit</button>
              <button type="button" class="post-action delete-action" data-delete-post="${escapeHTML(post._id)}">Delete</button>
            </div></td>
          </tr>`;
        }).join("");
      } catch (error) {
        console.error("Dashboard loading error:", error);
        postsTableBody.innerHTML = '<tr><td colspan="4" class="empty-state">Unable to load your posts.</td></tr>';
        showDashboardMessage(error.message, "error");
      }
    }

    postsTableBody.addEventListener("click", async event => {
      const editButton = event.target.closest("[data-edit-post]");
      const deleteButton = event.target.closest("[data-delete-post]");

      if (editButton) {
        window.location.href = `create-blog.html?edit=${encodeURIComponent(editButton.dataset.editPost)}`;
        return;
      }

      if (deleteButton && window.confirm("Are you sure you want to delete this post?")) {
        const postId = deleteButton.dataset.deletePost;

        try {
          const response = await fetch(`${API_BASE_URL}/api/blogs/${encodeURIComponent(postId)}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` }
          });
          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Unable to delete the post.");
          }

          showDashboardMessage("Blog post deleted.", "success");
          await loadDashboardPosts();
        } catch (error) {
          console.error("Delete error:", error);
          showDashboardMessage(error.message, "error");
        }
      }
    });

    document
      .querySelectorAll("[data-dashboard-logout], #logoutButton")
      .forEach(logoutButton => {
        logoutButton.addEventListener("click", () => {
          closeDashboardMenu();
          localStorage.removeItem("blogspace_token");
          window.location.replace("login.html");
        });
      });

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();

      if ([401, 403, 404].includes(response.status)) {
        localStorage.removeItem("blogspace_token");
        window.location.replace("login.html");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to load profile.");
      }

      const fullName = data.user.name;
      const firstName = fullName.trim().split(/\s+/)[0];
      welcomeName.textContent = firstName;
      sidebarUserName.textContent = fullName;
      sidebarAvatar.textContent = firstName.charAt(0).toUpperCase();
    } catch (error) {
      console.error("Dashboard profile loading error:", error);
      showDashboardMessage(error.message, "error");
    }

    await loadDashboardPosts();
  }
}

/* ===== BlogSpace Profile functionality ===== */

const profilePage = document.querySelector(".profile-page");

if (profilePage) {
  const token = localStorage.getItem("blogspace_token");
  const nameElement = document.getElementById("profileName");
  const emailElement = document.getElementById("profileEmail");
  const createdAtElement = document.getElementById("profileCreatedAt");
  const messageElement = document.getElementById("profileMessage");
  const avatarElement = document.getElementById("profileAvatar");

  function redirectInvalidSession() {
    localStorage.removeItem("blogspace_token");
    window.location.replace("login.html");
  }

  if (!token) {
    redirectInvalidSession();
  } else {
    (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = await response.json();

        if ([401, 403, 404].includes(response.status)) {
          redirectInvalidSession();
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Unable to load profile.");
        }

        nameElement.textContent = data.user.name;
        emailElement.textContent = data.user.email;
        avatarElement.textContent = data.user.name.trim().charAt(0).toUpperCase();
        createdAtElement.textContent = data.user.createdAt
          ? new Date(data.user.createdAt).toLocaleDateString(undefined, {
              year: "numeric",
              month: "long",
              day: "numeric"
            })
          : "Unavailable";
      } catch (error) {
        console.error("Profile loading error:", error);
        messageElement.textContent =
          error instanceof TypeError
            ? "Unable to connect to the server."
            : error.message;
        messageElement.className = "form-message error";
      }
    })();
  }

  const logoutButton = document.getElementById("profileLogoutButton");
  if (logoutButton) {
    logoutButton.addEventListener("click", () => {
      localStorage.removeItem("blogspace_token");
      window.location.replace("login.html");
    });
  }
}

/* ===== BlogSpace Create Blog functionality ===== */

const blogForm = document.getElementById("blogForm");

if (blogForm) {
  const titleInput = document.getElementById("blogTitle");
  const categoryInput = document.getElementById("blogCategory");
  const coverInput = document.getElementById("blogCover");
  const tagsInput = document.getElementById("blogTags");
  const contentInput = document.getElementById("blogContent");
  const characterCount = document.getElementById("characterCount");
  const blogMessage = document.getElementById("blogMessage");
  const saveDraftButton = document.getElementById("saveDraftButton");
  const publishButton = document.getElementById("publishButton");
  const editorHeading = document.getElementById("editorHeading");
  const editorStatus = document.getElementById("editorStatus");

  let editingPostId = null;
  let isSaving = false;
  const token = localStorage.getItem("blogspace_token");

  function showBlogMessage(text, type) {
    blogMessage.textContent = text;
    blogMessage.className = `form-message ${type}`;
  }

  function setSavingState(saving, action = "") {
    isSaving = saving;
    saveDraftButton.disabled = saving;
    publishButton.disabled = saving;

    if (saving) {
      (action === "draft" ? saveDraftButton : publishButton)
        .textContent = "Saving...";
    } else {
      saveDraftButton.textContent = "Save Draft";
      publishButton.textContent = editingPostId
        ? "Update & Publish →"
        : "Publish Blog →";
    }
  }

  function updateCharacterCount() {
    characterCount.textContent = contentInput.value.length;
  }

  contentInput.addEventListener("input", updateCharacterCount);

  if (!token) {
    window.location.replace("login.html");
  } else {
    initializeBlogEditor();
  }

  async function initializeBlogEditor() {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();

      if ([401, 403, 404].includes(response.status)) {
        localStorage.removeItem("blogspace_token");
        window.location.replace("login.html");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to load profile.");
      }

      document.getElementById("editorUserName").textContent =
        data.user.name || "Writer";

      const params = new URLSearchParams(window.location.search);
      editingPostId = params.get("edit");

      if (editingPostId) {
        loadPostForEditing(editingPostId);
      }
    } catch (error) {
      console.error("Blog editor profile loading error:", error);
      showBlogMessage(error.message, "error");
    }
  }

  async function loadPostForEditing(postId) {
    try {
      const response = await fetch(`${API_BASE_URL}/api/blogs/my`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load this post.");
      }

      const post = (data.blogs || []).find(item => item._id === postId);

      if (!post) {
        editingPostId = null;
        showBlogMessage("That post could not be found in your account.", "error");
        return;
      }

      titleInput.value = post.title || "";
      categoryInput.value = post.category || "";
      coverInput.value = post.cover || "";
      tagsInput.value = Array.isArray(post.tags) ? post.tags.join(", ") : "";
      contentInput.value = post.content || "";
      editorHeading.textContent = "Edit your blog";
      editorStatus.textContent = post.status === "published" ? "Published post" : "Draft";
      updateCharacterCount();
      publishButton.textContent = post.status === "published"
        ? "Update & Publish →"
        : "Publish Blog →";
      saveDraftButton.textContent = "Save as Draft";
    } catch (error) {
      console.error("Unable to load post:", error);
      showBlogMessage(error.message, "error");
    }
  }

  function validateCoverUrl() {
    const value = coverInput.value.trim();

    if (!value) return true;

    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:";
    } catch {
      return false;
    }
  }

  async function saveBlog(status) {
    if (isSaving) return;

    // Publishing requires all required fields to be valid.
    if (status === "published" && !blogForm.reportValidity()) {
      return;
    }

    const title = titleInput.value.trim();
    const category = categoryInput.value;
    const cover = coverInput.value.trim();
    const content = contentInput.value.trim();

    if (title.length > 120 || content.length > 20000) {
      showBlogMessage(
        "Your title or article exceeds the allowed length.",
        "error"
      );
      return;
    }

    if (status === "published") {
      if (title.length < 3) {
        showBlogMessage(
          "A published post needs a title of at least 3 characters.",
          "error"
        );
        return;
      }

      if (!category) {
        showBlogMessage(
          "Choose a category before publishing.",
          "error"
        );
        return;
      }

      if (content.length < 20) {
        showBlogMessage(
          "Add at least 20 characters to your story before publishing.",
          "error"
        );
        return;
      }
    }

    if (!validateCoverUrl()) {
      showBlogMessage(
        "Enter a valid HTTP or HTTPS cover image URL.",
        "error"
      );
      return;
    }

    setSavingState(true, status === "draft" ? "draft" : "publish");

    try {
      const payload = {
        title: title || "Untitled Draft",
        category: category || "Other",
        cover,
        content: content || " ",
        status,
        tags: tagsInput.value
          .split(",")
          .map(tag => tag.trim())
          .filter(Boolean)
      };
      const url = editingPostId
        ? `${API_BASE_URL}/api/blogs/${encodeURIComponent(editingPostId)}`
        : `${API_BASE_URL}/api/blogs`;
      const response = await fetch(url, {
        method: editingPostId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save your blog.");
      }

      showBlogMessage(
        status === "published"
          ? "Blog published successfully!"
          : "Draft saved successfully!",
        "success"
      );

      window.setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 700);
    } catch (error) {
      console.error("Unable to save blog:", error);
      showBlogMessage(error.message, "error");
    } finally {
      setSavingState(false);
    }
  }

  // Save Draft intentionally bypasses publish-only required validation.
  saveDraftButton.addEventListener("click", () => {
    saveBlog("draft");
  });

  // Publish or update an existing post.
  blogForm.addEventListener("submit", event => {
    event.preventDefault();
    saveBlog("published");
  });
}

/* ===== Blog details page ===== */

const blogDetails = document.getElementById("blogDetails");

if (blogDetails) {
  function detailsCoverUrl(value) {
    if (!value) return "";

    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:"
        ? url.href
        : "";
    } catch {
      return "";
    }
  }

  function detailsDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  }

  function escapeDetailsHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  async function loadBlogDetails() {
    const params = new URLSearchParams(window.location.search);
    const blogId = params.get("id");

    if (!blogId) {
      blogDetails.innerHTML =
        '<div class="blog-details-state"><h1>Blog unavailable</h1><p>No blog ID was provided.</p><a href="index.html" class="btn btn-primary">Back to Home</a></div>';
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/blogs/${encodeURIComponent(blogId)}`
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Blog unavailable.");
      }

      const blog = data.blog;
      const coverUrl = detailsCoverUrl(blog.cover);
      const authorName = blog.author?.name || "BlogSpace Writer";
      const publishedDate = detailsDate(blog.createdAt);

      blogDetails.innerHTML = `
        ${coverUrl
          ? `<img class="blog-details-cover" src="${escapeDetailsHTML(coverUrl)}" alt="Cover for ${escapeDetailsHTML(blog.title)}">`
          : '<div class="blog-details-cover-placeholder" aria-hidden="true">BlogSpace</div>'}
        <div class="blog-details-content">
          <p class="eyebrow">${escapeDetailsHTML(blog.category || "Other")}</p>
          <h1>${escapeDetailsHTML(blog.title)}</h1>
          <p class="blog-details-meta">By ${escapeDetailsHTML(authorName)}${publishedDate ? ` · ${publishedDate}` : ""}</p>
          <div class="blog-details-body">${escapeDetailsHTML(blog.content).replace(/\n/g, "<br>")}</div>
        </div>
      `;
    } catch (error) {
      console.error("Unable to load blog details:", error);
      blogDetails.innerHTML =
        `<div class="blog-details-state"><h1>Blog unavailable</h1><p>${escapeDetailsHTML(error.message)}</p><a href="index.html" class="btn btn-primary">Back to Home</a></div>`;
    }
  }

  loadBlogDetails();
}
