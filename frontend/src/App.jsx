import { useEffect, useRef, useState } from "react";
import "../styles.css";
import AdminDashboard from "./AdminDashboard.jsx";
import ConstructionStory from "./ConstructionStory.jsx";

function parsePriceAmount(price) {
  const match = String(price || "").replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s*([kmb])?/i);
  if (!match) return null;
  const multiplier = { k: 1_000, m: 1_000_000, b: 1_000_000_000 }[match[2]?.toLowerCase()] || 1;
  return Number(match[1]) * multiplier;
}

function Brand({ footer = false }) {
  return (
    <a className={`brand${footer ? " brand-footer" : ""}`} href="/#home" aria-label="Giza Properties home">
      <img className="brand-mark" src="/giza-logo.png" alt="" aria-hidden="true" />
      <span className="brand-name">
        <span className="brand-title">GIZA</span>
        <span className="brand-subtitle">PROPERTIES</span>
      </span>
    </a>
  );
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="site-header">
      <Brand />
      <button
        className="menu-toggle"
        type="button"
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={menuOpen}
        aria-controls="primary-navigation"
        onClick={() => setMenuOpen((isOpen) => !isOpen)}
      >
        <span />
        <span />
      </button>
      <nav
        className={`site-nav${menuOpen ? " is-open" : ""}`}
        id="primary-navigation"
        aria-label="Main navigation"
      >
        <a className="nav-link is-active" href="#home" onClick={closeMenu}>Home</a>
        <a className="nav-link" href="#properties" onClick={closeMenu}>Properties</a>
        <a className="nav-link" href="#about" onClick={closeMenu}>About</a>
        <a className="nav-link" href="/contact" onClick={closeMenu}>Contact</a>
        <a className="button button-small" href="/contact" onClick={closeMenu}>
          Inquire <span aria-hidden="true">→</span>
        </a>
      </nav>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero" id="home" aria-labelledby="hero-title">
      <div className="hero-content">
        <p className="eyebrow"><span /> Premium real estate in Rwanda</p>
        <h1 id="hero-title">
          BUY HOME<br />
          <span>IN KIGALI</span>
        </h1>
        <p className="hero-description">A place to call yours. A life to make your own.</p>
      </div>
      <a className="scroll-cue" href="#properties">
        <span className="scroll-icon" aria-hidden="true" />
        <span>Scroll to explore</span>
      </a>
      <p className="hero-location">Kigali, Rwanda <span>02°02′S 30°03′E</span></p>
    </section>
  );
}

function PropertyCard({ property }) {
  const title = property.title || "Kigali property";
  const location = [property.location, property.city].filter(Boolean).join(", ");
  const features = [
    property.bedrooms != null && {
      label: `${property.bedrooms} ${property.bedrooms === 1 ? "bed" : "beds"}`,
      type: "bed",
    },
    property.bathrooms != null && {
      label: `${property.bathrooms} ${property.bathrooms === 1 ? "bath" : "baths"}`,
      type: "bath",
    },
    property.areaSqm != null && {
      label: `${Number(property.areaSqm).toLocaleString()} m²`,
      type: "area",
    },
  ].filter(Boolean);

  return (
    <article className="property-card" data-reveal>
      <a
        className="property-card-link"
        href={`/properties/${encodeURIComponent(property._id)}`}
        aria-label={`View details for ${title}${location ? ` in ${location}` : ""}`}
      >
        <div className="property-image property-image-link">
          {property.imageUrl ? (
            <img
              src={property.imageUrl}
              alt={property.imageAlt || title}
              loading="lazy"
            />
          ) : (
            <span className="property-image-placeholder" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <path d="M7 22 24 8l17 14v18H29V28h-10v12H7V22Z" />
                <path d="M16 40V26" />
              </svg>
            </span>
          )}
          <span className={`property-tag${property.status === "For rent" ? " is-rent" : ""}`}>
            <span aria-hidden="true" />
            {property.status || "For sale"}
          </span>
          {property.featured && <span className="property-featured">Featured</span>}
        </div>
        <div className="property-info">
          <p className="property-price">{property.price || "Price on request"}</p>
          <h3>{title}</h3>
          <p className="property-location">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M13 6.7c0 3.1-5 7.3-5 7.3S3 9.8 3 6.7a5 5 0 1 1 10 0Z" />
              <circle cx="8" cy="6.5" r="1.5" />
            </svg>
            {location || "Kigali, Rwanda"}
          </p>
          <div className="property-card-divider" />
          <div className="property-features" aria-label="Property details">
            {features.length > 0 ? features.map((feature) => (
              <span className="property-feature" key={feature.type}>
                {feature.type === "bed" && (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M2.5 12.5V4.3M13.5 12.5V7.8a1 1 0 0 0-1-1h-9M2.5 9.5h11M5 6.8V4.5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v2.3" />
                  </svg>
                )}
                {feature.type === "bath" && (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 8V4.5a1.5 1.5 0 0 1 3 0V6M3 8h10v4H3zM4 12v1.5M12 12v1.5M6 8V6.8a1.2 1.2 0 0 1 2.4 0V8" />
                  </svg>
                )}
                {feature.type === "area" && (
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M2.5 13.5 13.5 2.5M3 5.5V3h2.5M10.5 13H13v-2.5M6 10l-2-2M9 7l-2-2" />
                  </svg>
                )}
                {feature.label}
              </span>
            )) : (
              <span className="property-feature property-feature-empty">
                Contact us for property details
              </span>
            )}
          </div>
        </div>
      </a>
    </article>
  );
}

const propertyInquiryTypes = [
  "Schedule a property viewing",
  "Ask about the price",
  "Request more photos or videos",
  "Request more information",
  "Discuss payment or rental terms",
  "Other",
];

function PropertyInquiryModal({ property, onClose }) {
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const submissionInProgress = useRef(false);
  const propertyLocation = [property.location, property.city].filter(Boolean).join(", ");

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKeyDown(event) {
      if (event.key === "Escape" && !submissionInProgress.current) onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  async function submitInquiry(event) {
    event.preventDefault();
    if (submissionInProgress.current) return;
    submissionInProgress.current = true;
    const formData = new FormData(event.currentTarget);
    const phone = String(formData.get("phone") || "").trim();
    if (!/^\+?[\d\s().-]{7,25}$/.test(phone) || phone.replace(/\D/g, "").length < 7) {
      submissionInProgress.current = false;
      setError("Enter a valid phone number with at least 7 digits.");
      return;
    }
    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          phone,
          email: formData.get("email"),
          topic: formData.get("topic"),
          message: formData.get("message"),
          propertyId: property._id,
          company: formData.get("company"),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Your inquiry could not be sent. Please try again.");
      }
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError.message || "Your inquiry could not be sent. Please try again.");
    } finally {
      submissionInProgress.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div
      className="inquiry-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submissionInProgress.current) onClose();
      }}
    >
      <section
        className="inquiry-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="property-inquiry-title"
      >
        <header className="inquiry-modal-header">
          <div>
            <p className="eyebrow eyebrow-dark"><span /> Giza Properties · Kigali</p>
            <h2 id="property-inquiry-title">
              {submitted ? "Thank you for reaching out." : "Ask us about this home"}
            </h2>
          </div>
          {!submitting && (
            <button className="inquiry-modal-close" type="button" aria-label="Close inquiry" onClick={onClose}>
              ×
            </button>
          )}
        </header>
        {submitted ? (
          <div className="inquiry-success" role="status">
            <p>GIZA Properties has received your inquiry about <strong>{property.title}</strong>.</p>
            <p>Thank you for your interest. Your message is safely recorded with the property details.</p>
            <button className="button" type="button" onClick={onClose}>Return to this property</button>
          </div>
        ) : (
          <>
            <div className="inquiry-property-summary">
              {property.imageUrl
                ? <img src={property.imageUrl} alt="" />
                : <div className="inquiry-property-placeholder" aria-hidden="true">G</div>}
              <div>
                <h3>{property.title}</h3>
                <p>{propertyLocation}</p>
                <p>{property.price || "Price on request"} · {property.status}</p>
                <small>Property ID: {property._id}</small>
              </div>
            </div>
            <form className="property-inquiry-form" onSubmit={submitInquiry}>
              <div className="property-inquiry-fields">
                <label>
                  Full name <span aria-hidden="true">*</span>
                  <input name="name" autoComplete="name" maxLength="120" required />
                </label>
                <label>
                  Phone number / WhatsApp <span aria-hidden="true">*</span>
                  <input
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    maxLength="30"
                    required
                  />
                </label>
                <label>
                  Email address <span className="inquiry-optional">(optional)</span>
                  <input name="email" type="email" autoComplete="email" maxLength="254" />
                </label>
                <label>
                  What can we help with? <span aria-hidden="true">*</span>
                  <select name="topic" defaultValue="" required>
                    <option value="" disabled>Select an inquiry type</option>
                    {propertyInquiryTypes.map((type) => <option key={type}>{type}</option>)}
                  </select>
                </label>
              </div>
              <label className="property-inquiry-message">
                Additional message <span className="inquiry-optional">(optional)</span>
                <textarea name="message" rows="4" maxLength="5000" />
              </label>
              <label className="inquiry-honeypot" aria-hidden="true">
                Company
                <input name="company" tabIndex="-1" autoComplete="off" />
              </label>
              {error && <p className="property-message inquiry-error" role="alert">{error}</p>}
              <div className="property-inquiry-actions">
                <button className="button" type="submit" disabled={submitting}>
                  {submitting ? "Sending inquiry…" : "Send inquiry"}
                </button>
                <button className="inquiry-cancel" type="button" onClick={onClose} disabled={submitting}>
                  Cancel
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

function PropertyDetails({ propertyId }) {
  const [property, setProperty] = useState(null);
  const [relatedProperties, setRelatedProperties] = useState([]);
  const [relatedError, setRelatedError] = useState("");
  const [activeImage, setActiveImage] = useState(0);
  const [inquiryOpen, setInquiryOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    setRelatedProperties([]);
    setRelatedError("");
    setActiveImage(0);

    async function loadProperty() {
      try {
        const response = await fetch(`/api/properties/${encodeURIComponent(propertyId)}`, {
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "This property could not be found.");
        }
        setProperty(data.property);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError(requestError.message);
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    async function loadRelatedProperties() {
      try {
        const response = await fetch("/api/properties", { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`Property recommendations could not be loaded (${response.status}).`);
        }

        const data = await response.json();
        if (!Array.isArray(data.properties)) {
          throw new Error("The property recommendations response is invalid.");
        }
        setRelatedProperties(
          data.properties
            .filter((item) => String(item._id) !== propertyId)
            .slice(0, 3),
        );
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setRelatedError("Other homes are unavailable right now.");
        }
      }
    }

    loadProperty();
    loadRelatedProperties();
    return () => controller.abort();
  }, [propertyId]);

  useEffect(() => {
    if (!property) return undefined;
    const previousTitle = document.title;
    document.title = `${property.title} | Giza Properties`;
    return () => {
      document.title = previousTitle;
    };
  }, [property]);

  if (loading) {
    return (
      <main className="detail-state">
        <p className="property-message" role="status">Loading property details…</p>
      </main>
    );
  }

  if (error || !property) {
    return (
      <main className="detail-state">
        <a className="detail-back-link" href="/#properties">← Back to properties</a>
        <p className="property-message" role="alert">{error || "This property could not be found."}</p>
      </main>
    );
  }

  const galleryImages = [...new Set([property.imageUrl, ...(property.galleryImages || [])].filter(Boolean))];
  const selectedImage = galleryImages[activeImage];
  const location = [property.location, property.city].filter(Boolean).join(", ");
  const features = [
    property.bedrooms != null && `${property.bedrooms} bedrooms`,
    property.bathrooms != null && `${property.bathrooms} bathrooms`,
    property.areaSqm != null && `${Number(property.areaSqm).toLocaleString()} m²`,
  ].filter(Boolean);

  return (
    <main className="property-detail-page">
      <div className="detail-topbar">
        <Brand />
        <a className="detail-back-link" href="/#properties">← Back to properties</a>
      </div>
      <div className="property-detail-content">
        <div className="detail-breadcrumb">
          <a href="/">Home</a><span>/</span><a href="/#properties">Properties</a><span>/</span><span>{property.title}</span>
        </div>
        <div className="property-detail-layout">
          <section className="detail-gallery" data-reveal aria-label={`${property.title} photos`}>
            <div className="detail-main-image">
              {selectedImage ? (
                <img src={selectedImage} alt={property.imageAlt || property.title} />
              ) : (
                <div className="property-image-placeholder" aria-hidden="true">
                  <svg viewBox="0 0 48 48">
                    <path d="M7 22 24 8l17 14v18H29V28h-10v12H7V22Z" />
                    <path d="M16 40V26" />
                  </svg>
                </div>
              )}
              <span className={`property-tag${property.status === "For rent" ? " is-rent" : ""}`}>
                <span aria-hidden="true" />{property.status}
              </span>
              {galleryImages.length > 1 && (
                <span className="detail-photo-count">{activeImage + 1} / {galleryImages.length}</span>
              )}
            </div>
            {galleryImages.length > 1 && (
              <div className="detail-thumbnails" aria-label="Choose a property photo">
                {galleryImages.map((imageUrl, index) => (
                  <button
                    className={`detail-thumbnail${activeImage === index ? " is-active" : ""}`}
                    key={imageUrl}
                    type="button"
                    aria-label={`View property photo ${index + 1}`}
                    aria-pressed={activeImage === index}
                    onClick={() => setActiveImage(index)}
                  >
                    <img src={imageUrl} alt="" />
                  </button>
                ))}
              </div>
            )}
          </section>
          <aside className="detail-summary" data-reveal>
            <p className="eyebrow eyebrow-dark"><span /> Giza Properties · Kigali</p>
            <h1>{property.title}</h1>
            <p className="detail-location">
              <span aria-hidden="true">⌖</span>{location || "Kigali, Rwanda"}
            </p>
            <p className="detail-price">{property.price || "Price on request"}</p>
            {property.featured && <span className="detail-featured">Featured property</span>}
            {features.length > 0 && (
              <div className="detail-feature-list">
                {features.map((feature) => <span key={feature}>{feature}</span>)}
              </div>
            )}
            <p className="detail-description">
              Discover this {property.status === "For rent" ? "home for rent" : "home for sale"} in
              {" "}{location || "Kigali"}. Contact our local team to arrange a viewing or learn more.
            </p>
            <button
              className="button detail-contact-button"
              type="button"
              onClick={() => setInquiryOpen(true)}
            >
              Inquire about this home <span aria-hidden="true">→</span>
            </button>
          </aside>
        </div>
        <section className="related-properties" aria-labelledby="related-properties-title">
          <div className="section-heading related-heading" data-reveal>
            <h2 id="related-properties-title">You may also like.</h2>
            <a className="text-link" href="/#properties">
              All properties <span aria-hidden="true">→</span>
            </a>
          </div>
          {relatedError && <p className="property-message" role="alert">{relatedError}</p>}
          {!relatedError && relatedProperties.length > 0 && (
            <div className="property-grid">
              {relatedProperties.map((relatedProperty) => (
                <PropertyCard
                  key={relatedProperty._id}
                  property={relatedProperty}
                />
              ))}
            </div>
          )}
          {!relatedError && relatedProperties.length === 0 && (
            <p className="property-message" role="status">
              More homes will appear here as new properties are listed.
            </p>
          )}
        </section>
      </div>
      {inquiryOpen && (
        <PropertyInquiryModal
          property={property}
          onClose={() => setInquiryOpen(false)}
        />
      )}
    </main>
  );
}

function Properties({
  searchFilters,
  onSearch,
  onClearSearch,
}) {
  const [properties, setProperties] = useState([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [bedrooms, setBedrooms] = useState("Any");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProperties() {
      try {
        const response = await fetch("/api/properties", { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`Property listings could not be loaded (${response.status}).`);
        }

        const data = await response.json();
        if (!Array.isArray(data.properties)) {
          throw new Error("The property listings response is invalid.");
        }
        setProperties(data.properties);
      } catch (requestError) {
        if (requestError.name !== "AbortError") {
          setError("Property listings are unavailable right now. Please try again soon.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadProperties();
    return () => controller.abort();
  }, []);

  const normalizedQuery = searchFilters.query.toLowerCase();
  const filteredProperties = properties.filter((property) => {
    const searchableText = [
      property.title,
      property.location,
      property.city,
      property.status,
      property.price,
    ].filter(Boolean).join(" ").toLowerCase();
    const matchesQuery = !normalizedQuery || searchableText.includes(normalizedQuery);
    const matchesStatus = searchFilters.status === "All"
      || property.status === searchFilters.status;
    const matchesBedrooms = searchFilters.bedrooms === "Any"
      || Number(property.bedrooms || 0) >= Number(searchFilters.bedrooms);
    const price = parsePriceAmount(property.price);
    const matchesMinPrice = !searchFilters.minPrice
      || (price !== null && price >= Number(searchFilters.minPrice));
    const matchesMaxPrice = !searchFilters.maxPrice
      || (price !== null && price <= Number(searchFilters.maxPrice));
    return matchesQuery && matchesStatus && matchesBedrooms && matchesMinPrice && matchesMaxPrice;
  });

  function submitSearch(event) {
    event.preventDefault();
    onSearch({ query: query.trim(), status, bedrooms, minPrice, maxPrice });
  }

  function clearFilters() {
    setQuery("");
    setStatus("All");
    setBedrooms("Any");
    setMinPrice("");
    setMaxPrice("");
    onClearSearch();
  }

  return (
    <section className="properties section-wrap" id="properties" aria-label="Property listings">
      <div className="section-heading" data-reveal>
        <div>
          <p className="eyebrow eyebrow-dark"><span /> Handpicked homes in Kigali</p>
          <p className="section-description">
            Explore distinctive homes, selected for the way you want to live.
          </p>
        </div>
        {searchFilters.active && (
          <button className="text-link property-clear-button" type="button" onClick={clearFilters}>
            Clear search <span aria-hidden="true">×</span>
          </button>
        )}
      </div>
      <form className="property-search" data-reveal role="search" onSubmit={submitSearch}>
        <label className="search-field search-location">
          <span>Location</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Area or neighborhood"
          />
        </label>
        <label className="search-field">
          <span>Property type</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option>All</option>
            <option>For sale</option>
            <option>For rent</option>
          </select>
        </label>
        <label className="search-field">
          <span>Bedrooms</span>
          <select value={bedrooms} onChange={(event) => setBedrooms(event.target.value)}>
            <option>Any</option>
            <option value="1">1+</option>
            <option value="2">2+</option>
            <option value="3">3+</option>
            <option value="4">4+</option>
          </select>
        </label>
        <label className="search-field">
          <span>Min price (RWF)</span>
          <input type="number" min="0" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} />
        </label>
        <label className="search-field">
          <span>Max price (RWF)</span>
          <input type="number" min="0" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} />
        </label>
        <button className="search-button" type="submit">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="5.5" />
            <path d="m15 15 5 5" />
          </svg>
          <span>Search</span>
        </button>
      </form>
      {loading && <p className="property-message" role="status">Loading homes in Kigali…</p>}
      {error && <p className="property-message" role="alert">{error}</p>}
      {!loading && !error && properties.length === 0 && (
        <p className="property-message" role="status">
          No homes are listed just yet. Check back soon.
        </p>
      )}
      {!loading && !error && properties.length > 0 && filteredProperties.length === 0 && (
        <p className="property-message" role="status">
          No homes match your search. Try another location or filter.
        </p>
      )}
      {!loading && !error && filteredProperties.length > 0 && (
        <div className="property-grid">
          {filteredProperties.map((property) => (
            <PropertyCard key={property._id} property={property} />
          ))}
        </div>
      )}
    </section>
  );
}

function About() {
  return (
    <section className="about" id="about">
      <div className="about-inner">
        <div className="about-image" data-reveal>
          <img
            src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85"
            alt="Contemporary home with a landscaped garden"
            loading="lazy"
          />
          <div className="about-image-note">
            <span>Local expertise</span>
            <strong>Kigali, Rwanda</strong>
          </div>
        </div>
        <div className="about-content" data-reveal>
          <p className="eyebrow"><span /> Who we are</p>
          <h2>Rooted in Kigali.<br /><em>Built around you.</em></h2>
          <p className="about-copy">
            Giza Properties is a local real estate partner helping people buy, rent,
            and find the right investment in Kigali. We combine trusted market knowledge
            with a personal, transparent approach to make every property decision feel clear.
          </p>
          <p className="about-copy">
            From the first conversation to the final keys, our team listens closely,
            understands your goals, and connects you with homes and opportunities that fit.
          </p>
          <a className="button button-outline" href="/contact">
            Work with us <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section className="contact-home section-wrap" id="contact" aria-labelledby="contact-home-title">
      <div className="contact-home-heading" data-reveal>
        <p className="eyebrow eyebrow-dark"><span /> Tell us what you have in mind</p>
        <h2 id="contact-home-title">Big plans start with <em>a conversation.</em></h2>
        <p>Looking for a home, exploring an investment, or have an idea to share? We’re listening.</p>
      </div>
      <div className="contact-home-layout">
        <aside className="contact-home-note" data-reveal>
          <div className="contact-note-mark" aria-hidden="true">
            <img src="/giza-logo.png" alt="" />
          </div>
          <p className="contact-note-kicker">Your next chapter</p>
          <h3>Let’s find the place that feels like yours.</h3>
          <p className="contact-note-copy">
            Share a little about what you’re looking for. Our Kigali team will help you
            take the next step with confidence.
          </p>
          <a href="mailto:hello@gizaproperties.com">
            hello@gizaproperties.com <span aria-hidden="true">↗</span>
          </a>
          <span className="contact-note-location">KIGALI · RWANDA</span>
        </aside>
        <ContactForm />
      </div>
    </section>
  );
}

function ContactForm() {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submitInquiry(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const formData = new FormData(formElement);
    setSubmitting(true);
    setSubmitted(false);
    setError("");

    try {
      const response = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.get("name"),
          email: formData.get("email"),
          topic: formData.get("topic"),
          message: formData.get("message"),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || "Your message could not be sent. Please try again.");
      }

      formElement.reset();
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError.message || "Your message could not be sent. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="contact-form" data-reveal onSubmit={submitInquiry}>
          <div className="contact-form-heading">
            <span>01 — Your message</span>
            <p>We’ll get back to you as soon as we can.</p>
          </div>
          <div className="contact-form-row">
            <label className="contact-field">
              <span>Your name</span>
              <input autoComplete="name" name="name" placeholder="e.g. Alex Uwimana" required />
            </label>
            <label className="contact-field">
              <span>Email address</span>
              <input
                autoComplete="email"
                name="email"
                type="email"
                placeholder="you@example.com"
                required
              />
            </label>
          </div>
          <label className="contact-field">
            <span>What is this about?</span>
            <select name="topic" defaultValue="Finding a home">
              <option>Finding a home</option>
              <option>Buying a property</option>
              <option>Renting a property</option>
              <option>Property investment</option>
              <option>Something else</option>
            </select>
          </label>
          <label className="contact-field">
            <span>Tell us your idea</span>
            <textarea
              name="message"
              placeholder="Share a little about what you’re looking for..."
              rows="5"
              required
            />
          </label>
          <div className="contact-form-submit">
            <button className="button" type="submit" disabled={submitting}>
              {submitting ? "Sending…" : "Send your message"} <span aria-hidden="true">→</span>
            </button>
            {submitted && (
              <p className="contact-form-status" role="status">
                Thank you — your message has been received. Our team will be in touch.
              </p>
            )}
            {error && <p className="admin-error" role="alert">{error}</p>}
          </div>
    </form>
  );
}

function ContactPage() {
  return (
    <main className="contact-page">
      <header className="contact-page-header">
        <a className="brand contact-page-brand" href="/" aria-label="Giza Properties home">
          <img className="brand-mark" src="/giza-logo.png" alt="" aria-hidden="true" />
          <span className="brand-name">
            <span className="brand-title">GIZA</span>
            <span className="brand-subtitle">PROPERTIES</span>
          </span>
        </a>
        <a className="contact-back-link" href="/#properties">
          Explore homes <span aria-hidden="true">→</span>
        </a>
      </header>
      <section className="contact-page-content" aria-labelledby="contact-page-title">
        <div className="contact-intro" data-reveal>
          <p className="eyebrow eyebrow-dark"><span /> Let’s talk property</p>
          <h1 id="contact-page-title">Your ideas start <em>here.</em></h1>
          <p>
            Tell us what you have in mind. Whether you’re looking for a home,
            exploring an investment, or simply have a question, our Kigali team
            would love to hear from you.
          </p>
          <a className="contact-email" href="mailto:hello@gizaproperties.com">
            hello@gizaproperties.com
          </a>
        </div>
        <ContactForm />
      </section>
      <Footer />
    </main>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand-block">
          <Brand footer />
          <p>Thoughtful real estate, local knowledge, and a better way to find your place in Kigali.</p>
          <div className="footer-socials" aria-label="Social media">
            <a href="https://www.instagram.com/giza.properties/" target="_blank" rel="noreferrer" aria-label="Giza Properties on Instagram">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle className="social-icon-fill" cx="17.5" cy="6.8" r="1" />
              </svg>
            </a>
            <a href="https://www.tiktok.com/@giza.properties?lang=en" target="_blank" rel="noreferrer" aria-label="Giza Properties on TikTok">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M14 3v11.2a4.2 4.2 0 1 1-3.5-4.1" />
                <path d="M14 3c.4 3.2 2.2 5.2 5 5.8" />
              </svg>
            </a>
            <a href="https://www.youtube.com/results?search_query=kigali+houses" target="_blank" rel="noreferrer" aria-label="Giza Properties on YouTube">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2.5" y="5" width="19" height="14" rx="4" />
                <path className="social-icon-fill" d="m10 9 5 3-5 3z" />
              </svg>
            </a>
            <span className="footer-social-static" aria-label="Facebook" title="Facebook">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M13.5 21v-8h2.8l.4-3h-3.2V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8z" />
              </svg>
            </span>
          </div>
        </div>
        <div className="footer-column">
          <h2>Explore</h2>
          <a href="/#home">Home</a>
          <a href="/#properties">Properties</a>
          <a href="/#about">Who we are</a>
          <a href="/contact">Contact us</a>
        </div>
        <div className="footer-column footer-contact-column">
          <h2>Get in touch</h2>
          <a href="mailto:hello@gizaproperties.com">hello@gizaproperties.com</a>
          <a href="tel:+250794388376">+250 794 388 376</a>
          <a href="https://wa.me/250794388376" target="_blank" rel="noreferrer">
            Message us on WhatsApp
          </a>
          <p>Kigali-Gisozi, Rwanda</p>
        </div>
      </div>
      <div className="footer-bottom">
        <span className="copyright">© {new Date().getFullYear()} Giza Properties. All rights reserved.</span>
        <a className="admin-link" href="/gizaadmin">Admin</a>
      </div>
    </footer>
  );
}

export default function App() {
  const pathname = window.location.pathname.replace(/\/+$/, "") || "/";
  const detailMatch = pathname.match(/^\/properties\/([^/]+)$/);
  const [searchFilters, setSearchFilters] = useState({
    query: "",
    status: "All",
    bedrooms: "Any",
    minPrice: "",
    maxPrice: "",
    active: false,
  });

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return undefined;

    const observedItems = new WeakSet();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, {
      threshold: 0.12,
      rootMargin: "0px 0px -35px 0px",
    });

    function observeRevealItems() {
      document.querySelectorAll("[data-reveal]").forEach((item) => {
        if (observedItems.has(item)) return;
        observedItems.add(item);
        observer.observe(item);
      });
    }

    document.documentElement.classList.add("has-scroll-reveal");
    observeRevealItems();
    const mutations = new MutationObserver(observeRevealItems);
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      observer.disconnect();
      document.documentElement.classList.remove("has-scroll-reveal");
    };
  }, []);

  function handleSearch(filters) {
    setSearchFilters({
      ...filters,
      active: Boolean(
        filters.query
        || filters.status !== "All"
        || filters.bedrooms !== "Any"
        || filters.minPrice
        || filters.maxPrice,
      ),
    });
  }

  function clearSearch() {
    setSearchFilters({
      query: "",
      status: "All",
      bedrooms: "Any",
      minPrice: "",
      maxPrice: "",
      active: false,
    });
  }

  if (detailMatch) {
    return <PropertyDetails propertyId={detailMatch[1]} />;
  }
  if (pathname === "/gizaadmin") {
    return <AdminPage />;
  }
  if (pathname === "/contact") {
    return <ContactPage />;
  }

  return (
    <>
      <Header />
      <main>
        <Hero />
        <ConstructionStory />
        <Properties
          searchFilters={searchFilters}
          onSearch={handleSearch}
          onClearSearch={clearSearch}
        />
        <About />
        <Contact />
      </main>
      <Footer />
    </>
  );
}

function AdminPage() {
  return <AdminDashboard />;
}
