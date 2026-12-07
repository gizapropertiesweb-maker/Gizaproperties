import { useCallback, useEffect, useRef, useState } from "react";

const emptyProperty = {
  title: "",
  location: "",
  city: "Kigali",
  status: "For sale",
  price: "",
  bedrooms: "",
  bathrooms: "",
  areaSqm: "",
  imageUrl: "",
  imageAlt: "",
  galleryImages: [],
  published: false,
  featured: false,
};

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || "https://gizaproperties.onrender.com").replace(/\/$/, "");
const adminTokenKey = "giza.admin.token";

async function adminRequest(url, options = {}) {
  const token = sessionStorage.getItem(adminTokenKey);
  const response = await fetch(`${apiBaseUrl}${url}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.body && !(options.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) return null;

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status}).`);
  }

  return data;
}

function AdminBrand() {
  return (
    <a className="admin-brand" href="/" aria-label="Giza Properties home">
      <img className="admin-brand-mark" src="/giza-logo.png" alt="" aria-hidden="true" />
      <span><strong>GIZA</strong><small>PROPERTIES ADMIN</small></span>
    </a>
  );
}

function AdminLogin({ onLogin, error, busy, configured }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    await onLogin(username, password);
  }

  return (
    <main className="admin-login-page">
      <section className="admin-login-card" aria-labelledby="admin-login-title">
        <AdminBrand />
        <p className="admin-eyebrow">Private workspace</p>
        <h1 id="admin-login-title">Welcome back.</h1>
        <p className="admin-login-copy">Sign in to manage your Kigali property listings.</p>
        {!configured && (
          <p className="admin-notice" role="status">
            Admin sign-in is not configured. Add ADMIN_USERNAME, ADMIN_PASSWORD, and
            SESSION_SECRET to your server .env file, then restart the app.
          </p>
        )}
        {error && <p className="admin-error" role="alert">{error}</p>}
        <form className="admin-form admin-login-form" onSubmit={handleSubmit}>
          <label>
            Username
            <input
              autoComplete="username"
              name="username"
              required
              value={username}
              onChange={(event) => setUsername(event.target.value)}
            />
          </label>
          <label>
            Password
            <input
              autoComplete="current-password"
              name="password"
              required
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <button className="admin-button admin-button-primary" type="submit" disabled={!configured || busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <a className="admin-back-link" href="/">← Back to Giza Properties</a>
      </section>
    </main>
  );
}

function PropertyForm({
  property,
  editing,
  saving,
  imageUploadsConfigured,
  onUploadImages,
  onSave,
  onCancel,
}) {
  const [form, setForm] = useState(property);
  const [uploadError, setUploadError] = useState("");
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const mainImageInput = useRef(null);
  const galleryImageInput = useRef(null);

  useEffect(() => {
    setForm(property);
  }, [property]);

  function updateField(event) {
    const { name, value, checked, type } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSave(form);
  }

  async function uploadMainImage(event) {
    const [file] = event.target.files || [];
    event.target.value = "";
    if (!file) return;

    setUploadingMain(true);
    setUploadError("");
    try {
      const [imageUrl] = await onUploadImages([file]);
      setForm((current) => ({ ...current, imageUrl }));
    } catch (requestError) {
      setUploadError(requestError.message);
    } finally {
      setUploadingMain(false);
    }
  }

  async function uploadGalleryImages(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length === 0) return;

    const currentCount = form.galleryImages?.length || 0;
    if (currentCount + files.length > 12) {
      setUploadError(`You can add up to ${12 - currentCount} more gallery images.`);
      return;
    }

    setUploadingGallery(true);
    setUploadError("");
    try {
      for (let index = 0; index < files.length; index += 6) {
        const newUrls = await onUploadImages(files.slice(index, index + 6));
        setForm((current) => ({
          ...current,
          galleryImages: [...(current.galleryImages || []), ...newUrls],
        }));
      }
    } catch (requestError) {
      setUploadError(requestError.message);
    } finally {
      setUploadingGallery(false);
    }
  }

  function removeGalleryImage(imageToRemove) {
    setForm((current) => ({
      ...current,
      galleryImages: current.galleryImages.filter((imageUrl) => imageUrl !== imageToRemove),
    }));
  }

  return (
    <form className="admin-form property-editor" onSubmit={handleSubmit}>
      <div className="admin-editor-heading">
        <div>
          <p className="admin-eyebrow">{editing ? "Update listing" : "New listing"}</p>
          <h2>{editing ? "Edit property" : "Add a property"}</h2>
        </div>
        {editing && (
          <button className="admin-button admin-button-quiet" type="button" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
      <label>
        Property title
        <input name="title" maxLength="120" required value={form.title} onChange={updateField} />
      </label>
      <div className="admin-field-row">
        <label>
          Neighborhood
          <input name="location" maxLength="100" required value={form.location} onChange={updateField} />
        </label>
        <label>
          City
          <input name="city" maxLength="80" value={form.city} onChange={updateField} />
        </label>
      </div>
      <div className="admin-field-row">
        <label>
          Listing type
          <select name="status" value={form.status} onChange={updateField}>
            <option>For sale</option>
            <option>For rent</option>
          </select>
        </label>
        <label>
          Price
          <input name="price" maxLength="60" placeholder="On request" value={form.price} onChange={updateField} />
        </label>
      </div>
      <div className="admin-field-row admin-field-row-three">
        <label>
          Bedrooms
          <input name="bedrooms" type="number" min="0" max="100" step="1" value={form.bedrooms ?? ""} onChange={updateField} />
        </label>
        <label>
          Bathrooms
          <input name="bathrooms" type="number" min="0" max="100" step="1" value={form.bathrooms ?? ""} onChange={updateField} />
        </label>
        <label>
          Area (m²)
          <input name="areaSqm" type="number" min="0" max="1000000" step="0.1" value={form.areaSqm ?? ""} onChange={updateField} />
        </label>
      </div>
      <label>
        Main card image
        <span className="admin-label-optional">Shown on the homepage card · JPEG, PNG, or WebP up to 8 MB</span>
      </label>
      <input
        ref={mainImageInput}
        className="admin-file-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Choose the main property image"
        onChange={uploadMainImage}
      />
      {form.imageUrl && (
        <div className="admin-upload-preview admin-main-image-preview">
          <img src={form.imageUrl} alt={form.imageAlt || "Main property preview"} />
          <button
            className="admin-image-remove"
            type="button"
            aria-label="Remove main property image"
            onClick={() => setForm((current) => ({ ...current, imageUrl: "" }))}
          >
            ×
          </button>
        </div>
      )}
      <button
        className="admin-button admin-button-quiet admin-upload-button"
        type="button"
        disabled={!imageUploadsConfigured || uploadingMain || saving}
        onClick={() => mainImageInput.current?.click()}
      >
        {uploadingMain ? "Uploading main image…" : form.imageUrl ? "Replace main image" : "Upload main image"}
      </button>
      <div className="admin-gallery-heading">
        <div>
          <strong>Property gallery</strong>
          <span>{form.galleryImages?.length || 0} / 12 photos · JPEG, PNG, or WebP up to 8 MB each</span>
        </div>
        <button
          className="admin-button admin-button-quiet admin-gallery-add"
          type="button"
          disabled={!imageUploadsConfigured || uploadingGallery || saving || (form.galleryImages?.length || 0) >= 12}
          onClick={() => galleryImageInput.current?.click()}
        >
          {uploadingGallery ? "Uploading…" : "Add photos"}
        </button>
      </div>
      <input
        ref={galleryImageInput}
        className="admin-file-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Choose property gallery photos"
        multiple
        onChange={uploadGalleryImages}
      />
      {(form.galleryImages?.length || 0) > 0 ? (
        <div className="admin-gallery-preview">
          {form.galleryImages.map((imageUrl, index) => (
            <div className="admin-upload-preview" key={imageUrl}>
              <img src={imageUrl} alt={`Property gallery photo ${index + 1}`} />
              <button
                className="admin-image-remove"
                type="button"
                aria-label={`Remove gallery photo ${index + 1}`}
                onClick={() => removeGalleryImage(imageUrl)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="admin-gallery-empty">Add extra photos for visitors to explore this home.</p>
      )}
      {uploadingGallery && <p className="admin-upload-status" role="status">Uploading photos to ImgBB…</p>}
      {!imageUploadsConfigured && (
        <p className="admin-upload-status">Add IMGBB_API_KEY to the server .env file to enable uploads.</p>
      )}
      {uploadError && <p className="admin-error" role="alert">{uploadError}</p>}
      <label>
        Image description
        <input name="imageAlt" maxLength="200" value={form.imageAlt} onChange={updateField} />
      </label>
      <div className="admin-checkboxes">
        <label className="admin-checkbox">
          <input name="published" type="checkbox" checked={form.published} onChange={updateField} />
          <span>Published on homepage</span>
        </label>
        <label className="admin-checkbox">
          <input name="featured" type="checkbox" checked={form.featured} onChange={updateField} />
          <span>Featured listing</span>
        </label>
      </div>
      <button
        className="admin-button admin-button-primary"
        type="submit"
        disabled={saving || uploadingMain || uploadingGallery}
      >
        {saving ? "Saving…" : editing ? "Save changes" : "Add property"}
      </button>
    </form>
  );
}

function AdminDashboard() {
  const [authenticated, setAuthenticated] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [imageUploadsConfigured, setImageUploadsConfigured] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [properties, setProperties] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [propertyToEdit, setPropertyToEdit] = useState(null);
  const [activeSection, setActiveSection] = useState("overview");
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState("All");
  const [inquiryPropertyFilter, setInquiryPropertyFilter] = useState("All");

  const filteredInquiries = inquiries.filter((inquiry) => {
    const status = inquiry.status === "Closed" ? "Completed" : inquiry.status;
    const propertyId = inquiry.propertyId?._id || inquiry.propertyId || "";
    return (inquiryStatusFilter === "All" || status === inquiryStatusFilter)
      && (inquiryPropertyFilter === "All" || String(propertyId) === inquiryPropertyFilter);
  });

  const loadProperties = useCallback(async () => {
    const data = await adminRequest("/api/admin/properties");
    if (!Array.isArray(data.properties)) {
      throw new Error("The property listings response is invalid.");
    }
    setProperties(data.properties);
  }, []);

  const loadInquiries = useCallback(async () => {
    const data = await adminRequest("/api/admin/inquiries");
    if (!Array.isArray(data.inquiries)) {
      throw new Error("The contact inquiries response is invalid.");
    }
    setInquiries(data.inquiries);
  }, []);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const session = await adminRequest("/api/admin/session");
        if (!active) return;
        setConfigured(session.configured);
        setImageUploadsConfigured(session.imageUploadsConfigured);
        setAuthenticated(session.authenticated);
        if (session.authenticated) {
          await Promise.all([loadProperties(), loadInquiries()]);
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    checkSession();
    return () => {
      active = false;
    };
  }, [loadInquiries, loadProperties]);

  async function uploadImages(files) {
    const formData = new FormData();
    files.forEach((file) => formData.append("images", file));
    const data = await adminRequest("/api/admin/images", {
      method: "POST",
      body: formData,
    });
    if (!Array.isArray(data.urls) || data.urls.length !== files.length) {
      throw new Error("Image upload did not return all image URLs.");
    }
    return data.urls;
  }

  async function signIn(username, password) {
    setBusy(true);
    setError("");
    try {
      const data = await adminRequest("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      if (data.token) sessionStorage.setItem(adminTokenKey, data.token);
      setAuthenticated(true);
      await Promise.all([loadProperties(), loadInquiries()]);
    } catch (requestError) {
      sessionStorage.removeItem(adminTokenKey);
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await adminRequest("/api/admin/logout", { method: "POST" });
      sessionStorage.removeItem(adminTokenKey);
      setAuthenticated(false);
      setProperties([]);
      setInquiries([]);
      setPropertyToEdit(null);
    } catch (requestError) {
      sessionStorage.removeItem(adminTokenKey);
      setAuthenticated(false);
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveProperty(form) {
    setBusy(true);
    setError("");
    try {
      await adminRequest(
        propertyToEdit
          ? `/api/admin/properties/${encodeURIComponent(propertyToEdit._id)}`
          : "/api/admin/properties",
        {
          method: propertyToEdit ? "PUT" : "POST",
          body: JSON.stringify(form),
        },
      );
      await loadProperties();
      setPropertyToEdit(null);
      setActiveSection("listings");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteProperty(property) {
    if (!window.confirm(`Delete "${property.title}"? This cannot be undone.`)) return;

    setBusy(true);
    setError("");
    try {
      await adminRequest(`/api/admin/properties/${encodeURIComponent(property._id)}`, {
        method: "DELETE",
      });
      setProperties((current) => current.filter((item) => item._id !== property._id));
      if (propertyToEdit?._id === property._id) setPropertyToEdit(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateInquiryStatus(inquiry, status) {
    setBusy(true);
    setError("");
    try {
      const data = await adminRequest(`/api/admin/inquiries/${encodeURIComponent(inquiry._id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setInquiries((current) => current.map((item) => item._id === inquiry._id ? data.inquiry : item));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteInquiry(inquiry) {
    if (!window.confirm(`Delete the inquiry from ${inquiry.name}? This cannot be undone.`)) return;

    setBusy(true);
    setError("");
    try {
      await adminRequest(`/api/admin/inquiries/${encodeURIComponent(inquiry._id)}`, {
        method: "DELETE",
      });
      setInquiries((current) => current.filter((item) => item._id !== inquiry._id));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function startNewProperty() {
    setPropertyToEdit(null);
    setActiveSection("add-property");
  }

  if (checkingSession) {
    return <main className="admin-login-page"><p className="admin-loading">Loading admin workspace…</p></main>;
  }

  if (!authenticated) {
    return (
      <AdminLogin
        onLogin={signIn}
        error={error}
        busy={busy}
        configured={configured}
      />
    );
  }

  return (
    <main className="admin-dashboard">
      <header className="admin-topbar">
        <AdminBrand />
        <div className="admin-topbar-actions">
          <a className="admin-back-link" href="/">View website ↗</a>
          <button className="admin-button admin-button-quiet" type="button" onClick={signOut} disabled={busy}>
            Sign out
          </button>
        </div>
      </header>
      <div className="admin-shell">
        <aside className="admin-sidebar" aria-label="Admin dashboard navigation">
          <p className="admin-sidebar-label">WORKSPACE</p>
          <nav className="admin-sidebar-nav">
            <button
              className={`admin-sidebar-link${activeSection === "overview" ? " is-active" : ""}`}
              type="button"
              onClick={() => setActiveSection("overview")}
            >
              <span className="admin-sidebar-icon" aria-hidden="true">⌂</span>
              Overview
            </button>
            <button
              className={`admin-sidebar-link${activeSection === "listings" ? " is-active" : ""}`}
              type="button"
              onClick={() => setActiveSection("listings")}
            >
              <span className="admin-sidebar-icon" aria-hidden="true">▤</span>
              Properties
              <span className="admin-sidebar-count">{properties.length}</span>
            </button>
            <button
              className={`admin-sidebar-link${activeSection === "add-property" ? " is-active" : ""}`}
              type="button"
              onClick={startNewProperty}
            >
              <span className="admin-sidebar-icon" aria-hidden="true">＋</span>
              Add property
            </button>
            <button
              className={`admin-sidebar-link${activeSection === "inquiries" ? " is-active" : ""}`}
              type="button"
              onClick={() => setActiveSection("inquiries")}
            >
              <span className="admin-sidebar-icon" aria-hidden="true">✉</span>
              Inquiries
              {inquiries.filter((inquiry) => inquiry.status === "New").length > 0 && (
                <span className="admin-sidebar-count is-new">
                  {inquiries.filter((inquiry) => inquiry.status === "New").length}
                </span>
              )}
            </button>
          </nav>
          <div className="admin-sidebar-footer">
            <span className="admin-sidebar-avatar" aria-hidden="true">G</span>
            <span><strong>Giza Properties</strong><small>Administrator</small></span>
          </div>
        </aside>
        <section className="admin-content">
          <div className="admin-page-heading">
            <div>
              <p className="admin-eyebrow">Giza Properties · Kigali, Rwanda</p>
              <h1>
                {activeSection === "overview" && "Overview"}
                {activeSection === "listings" && "Properties"}
                {activeSection === "add-property" && (propertyToEdit ? "Edit property" : "Add a property")}
                {activeSection === "inquiries" && "Property inquiries"}
              </h1>
              <p>
                {activeSection === "overview" && "Here’s what’s happening with your property business."}
                {activeSection === "listings" && "Manage the homes visitors see on your website."}
                {activeSection === "add-property" && "Create and publish a new property listing."}
                {activeSection === "inquiries" && "Review and manage requests from property visitors."}
              </p>
            </div>
            {activeSection === "listings" && (
              <button className="admin-button admin-button-primary" type="button" onClick={startNewProperty}>
                + Add property
              </button>
            )}
          </div>

          {error && <p className="admin-error" role="alert">{error}</p>}

          {activeSection === "overview" && (
            <section className="admin-overview">
              <div className="admin-metric-grid">
                <article className="admin-metric-card">
                  <span className="admin-metric-icon">▤</span>
                  <p>Total properties</p>
                  <strong>{properties.length}</strong>
                  <span>{properties.filter((property) => property.published).length} live on website</span>
                </article>
                <article className="admin-metric-card">
                  <span className="admin-metric-icon">⌂</span>
                  <p>Published listings</p>
                  <strong>{properties.filter((property) => property.published).length}</strong>
                  <span>Visible to visitors</span>
                </article>
                <article className="admin-metric-card">
                  <span className="admin-metric-icon">✉</span>
                  <p>New messages</p>
                  <strong>{inquiries.filter((inquiry) => inquiry.status === "New").length}</strong>
                  <span>{inquiries.length} total inquiries</span>
                </article>
              </div>
              <div className="admin-overview-grid">
                <section className="admin-panel" aria-labelledby="recent-inquiries-heading">
                  <div className="admin-panel-heading">
                    <div><p className="admin-eyebrow">Inbox</p><h2 id="recent-inquiries-heading">Recent messages</h2></div>
                    <button className="admin-text-button" type="button" onClick={() => setActiveSection("inquiries")}>
                      View inquiries →
                    </button>
                  </div>
                  {inquiries.length === 0 ? (
                    <p className="admin-empty">New website messages will appear here.</p>
                  ) : inquiries.slice(0, 4).map((inquiry) => (
                    <button
                      className="admin-recent-inquiry"
                      key={inquiry._id}
                      type="button"
                      onClick={() => setActiveSection("inquiries")}
                    >
                      <span className={`admin-inquiry-dot${inquiry.status !== "New" ? " is-read" : ""}`} />
                      <span><strong>{inquiry.name}</strong><small>{inquiry.topic}</small></span>
                      <time>{new Date(inquiry.createdAt).toLocaleDateString()}</time>
                    </button>
                  ))}
                </section>
                <section className="admin-panel admin-quick-actions" aria-labelledby="quick-actions-heading">
                  <div className="admin-panel-heading"><div><p className="admin-eyebrow">Shortcuts</p><h2 id="quick-actions-heading">Quick actions</h2></div></div>
                  <button type="button" onClick={startNewProperty}><span>＋</span><span><strong>Add a property</strong><small>Create a listing for your website</small></span><b>→</b></button>
                  <button type="button" onClick={() => setActiveSection("inquiries")}><span>✉</span><span><strong>View inquiries</strong><small>Read requests from your visitors</small></span><b>→</b></button>
                </section>
              </div>
            </section>
          )}

          {activeSection === "listings" && (
            <section className="admin-listings" aria-labelledby="listing-list-title">
              <div className="admin-section-heading">
                <h2 id="listing-list-title">All properties</h2>
                <span>{properties.length} total · Up to 100</span>
              </div>
              {properties.length === 0 ? (
                <p className="admin-empty">No properties yet. Add your first listing to get started.</p>
              ) : (
                <div className="admin-listing-grid">
                  {properties.map((property) => (
                    <article className="admin-listing" key={property._id}>
                      {property.imageUrl ? (
                        <img className="admin-listing-image" src={property.imageUrl} alt={property.imageAlt || property.title} />
                      ) : (
                        <div className="admin-listing-placeholder" aria-hidden="true">G</div>
                      )}
                      <div className="admin-listing-body">
                        <div className="admin-listing-meta">
                          <span className={`admin-status${property.published ? " is-published" : ""}`}>
                            {property.published ? "Published" : "Draft"}
                          </span>
                          {property.featured && <span className="admin-featured">Featured</span>}
                        </div>
                        <h3>{property.title}</h3>
                        <p>{property.location}, {property.city}</p>
                        {(property.bedrooms != null || property.bathrooms != null || property.areaSqm != null) && (
                          <p className="admin-listing-features">
                            {[
                              property.bedrooms != null ? `${property.bedrooms} bd` : null,
                              property.bathrooms != null ? `${property.bathrooms} ba` : null,
                              property.areaSqm != null ? `${Number(property.areaSqm).toLocaleString()} m²` : null,
                            ].filter(Boolean).join(" · ")}
                          </p>
                        )}
                        <div className="admin-listing-footer">
                          <span>{property.status} · {property.price}</span>
                          <div>
                            <button
                              className="admin-text-button"
                              type="button"
                              onClick={() => {
                                setPropertyToEdit(property);
                                setActiveSection("add-property");
                              }}
                              disabled={busy}
                            >
                              Edit
                            </button>
                            <button
                              className="admin-text-button admin-delete-button"
                              type="button"
                              onClick={() => deleteProperty(property)}
                              disabled={busy}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeSection === "add-property" && (
            <PropertyForm
              key={propertyToEdit?._id || "new"}
              property={propertyToEdit || emptyProperty}
              editing={Boolean(propertyToEdit)}
              saving={busy}
              imageUploadsConfigured={imageUploadsConfigured}
              onUploadImages={uploadImages}
              onSave={saveProperty}
              onCancel={() => {
                setPropertyToEdit(null);
                setActiveSection("listings");
              }}
            />
          )}

          {activeSection === "inquiries" && (
            <section className="admin-inbox" aria-label="Property inquiries">
              <div className="admin-section-heading">
                <div><h2>Website inquiries</h2><p>Property requests and messages submitted by visitors.</p></div>
                <span>{filteredInquiries.length} of {inquiries.length}</span>
              </div>
              <div className="admin-inquiry-filters">
                <label>
                  Status
                  <select value={inquiryStatusFilter} onChange={(event) => setInquiryStatusFilter(event.target.value)}>
                    <option>All</option>
                    <option>New</option>
                    <option>Contacted</option>
                    <option>Viewing Scheduled</option>
                    <option>Completed</option>
                    <option>Cancelled</option>
                  </select>
                </label>
                <label>
                  Property
                  <select value={inquiryPropertyFilter} onChange={(event) => setInquiryPropertyFilter(event.target.value)}>
                    <option value="All">All properties</option>
                    {properties.map((property) => (
                      <option key={property._id} value={property._id}>{property.title}</option>
                    ))}
                  </select>
                </label>
              </div>
              {inquiries.length === 0 ? (
                <p className="admin-empty">No messages yet. New requests from the website will appear here.</p>
              ) : filteredInquiries.length === 0 ? (
                <p className="admin-empty">No inquiries match these filters.</p>
              ) : (
                <div className="admin-inquiry-list">
                  {filteredInquiries.map((inquiry) => {
                    const property = inquiry.propertyId && typeof inquiry.propertyId === "object"
                      ? inquiry.propertyId
                      : null;
                    const propertyTitle = property?.title || inquiry.propertyTitle || "General website inquiry";
                    const propertyLocation = property
                      ? [property.location, property.city].filter(Boolean).join(", ")
                      : inquiry.propertyLocation;
                    const propertyId = property?._id || inquiry.propertyId;
                    const phoneDigits = (inquiry.phone || "").replace(/\D/g, "");
                    const status = inquiry.status === "Closed" ? "Completed" : inquiry.status;

                    return (
                    <article className="admin-inquiry-card" key={inquiry._id}>
                      <div className="admin-inquiry-card-top">
                        <div>
                          <span className={`admin-inquiry-status is-${status.toLowerCase().replace(/\s+/g, "-")}`}>{status}</span>
                          <time dateTime={inquiry.createdAt}>{new Date(inquiry.createdAt).toLocaleString()}</time>
                        </div>
                        <button
                          className="admin-text-button admin-delete-button"
                          type="button"
                          onClick={() => deleteInquiry(inquiry)}
                          disabled={busy}
                        >
                          Delete
                        </button>
                      </div>
                      <h3>{inquiry.name}</h3>
                      <div className="admin-inquiry-contact">
                        {inquiry.phone && <a href={`tel:${encodeURIComponent(inquiry.phone)}`}>{inquiry.phone}</a>}
                        {phoneDigits.length >= 7 && (
                          <a href={`https://wa.me/${phoneDigits}`} target="_blank" rel="noreferrer">WhatsApp ↗</a>
                        )}
                        {inquiry.email && <a href={`mailto:${encodeURIComponent(inquiry.email)}`}>{inquiry.email}</a>}
                        <span>{inquiry.topic}</span>
                      </div>
                      <div className="admin-inquiry-property">
                        {(property?.imageUrl || inquiry.propertyImageUrl) && (
                          <img src={property?.imageUrl || inquiry.propertyImageUrl} alt="" />
                        )}
                        <div>
                          <strong>{propertyTitle}</strong>
                          {propertyLocation && <span>{propertyLocation}</span>}
                          {(property?.price || inquiry.propertyPrice) && (
                            <span>{property?.price || inquiry.propertyPrice} · {property?.status || inquiry.propertyStatus}</span>
                          )}
                          {propertyId && <small>Property ID: {typeof propertyId === "object" ? propertyId._id : propertyId}</small>}
                        </div>
                      </div>
                      <details className="admin-inquiry-details">
                        <summary>View full inquiry details</summary>
                        <p className="admin-inquiry-message">
                          {inquiry.message || "No additional message provided."}
                        </p>
                        <dl>
                          <div><dt>Inquiry type</dt><dd>{inquiry.topic}</dd></div>
                          <div><dt>Received</dt><dd>{new Date(inquiry.createdAt).toLocaleString()}</dd></div>
                          <div><dt>Email</dt><dd>{inquiry.email || "Not provided"}</dd></div>
                        </dl>
                      </details>
                      <div className="admin-inquiry-actions">
                        {inquiry.email && (
                          <a className="admin-button admin-button-quiet" href={`mailto:${encodeURIComponent(inquiry.email)}?subject=${encodeURIComponent(`Re: ${inquiry.topic}`)}`}>
                            Email customer ↗
                          </a>
                        )}
                        <label>
                          Status
                          <select
                            value={status}
                            onChange={(event) => updateInquiryStatus(inquiry, event.target.value)}
                            disabled={busy}
                          >
                            <option>New</option>
                            <option>Contacted</option>
                            <option>Viewing Scheduled</option>
                            <option>Completed</option>
                            <option>Cancelled</option>
                          </select>
                        </label>
                      </div>
                    </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </section>
      </div>
    </main>
  );
}

export default AdminDashboard;
