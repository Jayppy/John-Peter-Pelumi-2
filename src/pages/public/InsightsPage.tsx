import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Lock, Search, Sparkles, Unlock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { GatedUnlockCard } from '../../components/GatedUnlockCard';
import { SafeImage } from '../../components/SafeImage';
import { SeoHead } from '../../components/SeoHead';
import { ASSET_IMAGES } from '../../config/defaults';
import { useAuth } from '../../contexts/AuthContext';
import { useSiteData } from '../../contexts/SiteDataContext';

const ARTICLE_CATEGORIES = [
  'All',
  'Freelancing & Digital Skills',
  'AI Tools & Technology',
  'Entrepreneurship',
  'Network Marketing & Business Development',
  'Leadership & Personal Development',
  'Student Opportunities & Career Development',
] as const;

export function InsightsPage() {
  const { articles, contentAccess, settings } = useSiteData();
  const { isAdmin } = useAuth();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');

  const isUnlocked = contentAccess.unlocked || isAdmin;

  // Filter only published articles for public viewing
  const publishedArticles = useMemo(() => {
    return articles.filter((a) => a.published || isAdmin);
  }, [articles, isAdmin]);

  const featuredArticle = useMemo(() => {
    return publishedArticles.find((a) => a.featured && a.published) || publishedArticles[0];
  }, [publishedArticles]);

  const filtered = useMemo(() => {
    return publishedArticles.filter((a) => {
      const catOk = selectedCategory === 'All' || a.category === selectedCategory;
      const q = searchTerm.trim().toLowerCase();
      const searchOk =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.author.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [publishedArticles, selectedCategory, searchTerm]);

  const latestArticles = useMemo(() => {
    return filtered.filter((a) => a.id !== featuredArticle?.id);
  }, [filtered, featuredArticle]);

  return (
    <>
      <SeoHead
        path="/blog"
        title="Editorial Journal & Insights"
        description="Essays and articles from John Peter Pelumi on AI technology, practical freelancing, entrepreneurship, leadership, and personal growth."
        image={ASSET_IMAGES.insightsCover}
      />

      {/* Editorial Hero */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs uppercase tracking-wider font-medium text-[var(--accent-gold)]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Editorial Journal</span>
            </div>
            <h1 className="font-display text-4xl sm:text-6xl font-semibold text-[var(--text-primary)] text-balance">
              Insights &amp; Blog
            </h1>
            <p className="text-base sm:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              Thoughtful perspectives and practical essays on freelancing, AI workflows, leadership, and NeoLife business education. Unlock once with your email for {settings.unlockDurationDays || 30}-day access across all articles.
            </p>
            <div className="flex flex-wrap items-center gap-6 pt-2 text-xs">
              {isUnlocked ? (
                <span className="inline-flex items-center gap-1.5 text-[var(--status-success-text)] font-medium">
                  <Unlock className="w-4 h-4" />
                  <span>Full reader access active on this browser</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
                  <Lock className="w-4 h-4 text-[var(--accent-gold)]" />
                  <span>Email unlock required for full article reading</span>
                </span>
              )}
              <Link
                to="/resources"
                className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)] hover:underline underline-offset-4"
              >
                <span>Browse Resources Library</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="aspect-[16/10] overflow-hidden border border-[var(--border-hairline)]">
              <SafeImage
                src={ASSET_IMAGES.insightsCover}
                alt="Insights editorial desk"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Category Navigation & Search */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/60 sticky top-16 z-20 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {ARTICLE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[var(--accent-navy)] text-[var(--bg-canvas)]'
                    : 'border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search articles by title or topic..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
            />
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
        {!isUnlocked && <GatedUnlockCard title="Unlock All Insights Articles &amp; Gated Resources" />}

        {/* Featured Article Marquee (when no active search/category filter restricts it) */}
        {featuredArticle && selectedCategory === 'All' && !searchTerm.trim() && (
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center overflow-hidden">
            <div className="lg:col-span-7 p-8 sm:p-10 space-y-4">
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] font-medium">
                <span className="text-[var(--accent-gold)] uppercase tracking-wider">Featured Essay</span>
                <span aria-hidden="true">·</span>
                <span>{featuredArticle.category}</span>
                <span aria-hidden="true">·</span>
                <span>{featuredArticle.publishedAt || 'Recent'}</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[var(--text-primary)] text-balance">
                <Link to={`/blog/${featuredArticle.slug}`} className="hover:underline">
                  {featuredArticle.title}
                </Link>
              </h2>
              <p className="text-base text-[var(--text-secondary)] leading-relaxed">
                {featuredArticle.summary}
              </p>
              <div className="pt-2">
                <Link
                  to={`/blog/${featuredArticle.slug}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] hover:opacity-90"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Read Full Article</span>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5 h-full">
              <Link to={`/blog/${featuredArticle.slug}`} className="block h-full aspect-[16/11] bg-[var(--bg-surface)]">
                <SafeImage
                  src={featuredArticle.coverImage || ASSET_IMAGES.insightsCover}
                  alt={featuredArticle.title}
                  className="w-full h-full object-cover"
                />
              </Link>
            </div>
          </div>
        )}

        {/* Latest Articles Grid */}
        <div className="space-y-8">
          <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-4">
            <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
              {selectedCategory === 'All' && !searchTerm.trim() ? 'Latest Articles' : 'Search & Filter Results'}
            </h2>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              {filtered.length} {filtered.length === 1 ? 'article' : 'articles'}
            </span>
          </div>

          {latestArticles.length > 0 || (selectedCategory === 'All' && !searchTerm.trim() && filtered.length > 0) ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {(selectedCategory === 'All' && !searchTerm.trim() ? latestArticles : filtered).map((article) => (
                <article
                  key={article.id}
                  className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex flex-col justify-between"
                >
                  <div>
                    <Link
                      to={`/blog/${article.slug}`}
                      className="block aspect-[16/10] border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
                    >
                      <SafeImage
                        src={article.coverImage || ASSET_IMAGES.insightsCover}
                        alt={article.title}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                    <div className="p-6 space-y-3">
                      <div className="text-xs text-[var(--text-muted)] flex items-center gap-2">
                        <span>{article.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{article.publishedAt || 'Published'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[var(--accent-gold)]">
                          {article.isGated ? 'Email Gate' : 'Open'}
                        </span>
                      </div>
                      <h3 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                        <Link to={`/blog/${article.slug}`} className="hover:underline">
                          {article.title}
                        </Link>
                      </h3>
                      <p className="text-sm text-[var(--text-secondary)] line-clamp-3 leading-relaxed">
                        {article.summary}
                      </p>
                    </div>
                  </div>
                  <div className="px-6 pb-6 pt-2">
                    <Link
                      to={`/blog/${article.slug}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] underline underline-offset-4"
                    >
                      <span>Read Article</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-12 text-center space-y-3 max-w-xl mx-auto">
              <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                No Articles Found
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                No published articles match your current category or search term. Try resetting your filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchTerm('');
                }}
                className="px-4 py-2 text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-canvas)]"
              >
                Reset All Filters
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
