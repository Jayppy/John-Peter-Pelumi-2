import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Check, Copy, Download, Lock, Share2 } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { GatedUnlockCard } from '../../components/GatedUnlockCard';
import { SafeImage } from '../../components/SafeImage';
import { SeoHead } from '../../components/SeoHead';
import { ASSET_IMAGES } from '../../config/defaults';
import { useAuth } from '../../contexts/AuthContext';
import { useConsentAnalytics } from '../../contexts/ConsentAnalyticsContext';
import { useSiteData } from '../../contexts/SiteDataContext';
import {
  downloadAuthorizedArticleAttachment,
  unsealProtectedContent,
} from '../../services/apiClient';

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { articles, contentAccess } = useSiteData();
  const { isAdmin } = useAuth();
  const { trackEvent } = useConsentAnalytics();

  const article = articles.find((a) => a.slug === slug || a.id === slug);
  const [unsealedBody, setUnsealedBody] = useState<string>('');
  const [downloadingAttachment, setDownloadingAttachment] = useState(false);
  const [loadingContent, setLoadingContent] = useState(false);
  const [unsealError, setUnsealError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Draft check: if article is not published and viewer is not admin, treat as not found
  const isAccessible = article && (article.published || isAdmin);
  const canRead = !article?.isGated || contentAccess.unlocked || isAdmin;

  useEffect(() => {
    if (!article || !isAccessible || !canRead) return;
    let cancelled = false;
    setLoadingContent(true);
    setUnsealError(null);

    const load = async () => {
      try {
        if (article.sealedContent) {
          const text = await unsealProtectedContent(article.sealedContent, isAdmin);
          if (!cancelled) setUnsealedBody(text);
        } else {
          if (!cancelled) setUnsealedBody(article.publicExcerpt || article.summary);
        }
      } catch (err) {
        if (!cancelled) {
          setUnsealError(
            err instanceof Error ? err.message : 'Your 30-day unlock session expired. Please unlock again.'
          );
        }
      } finally {
        if (!cancelled) setLoadingContent(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [article, isAccessible, canRead, isAdmin]);

  // Related articles and prev/next navigation
  const { relatedArticles, prevArticle, nextArticle } = useMemo(() => {
    if (!article) return { relatedArticles: [], prevArticle: null, nextArticle: null };
    const published = articles.filter((a) => a.published || isAdmin);
    const idx = published.findIndex((a) => a.id === article.id);
    const prev = idx > 0 ? published[idx - 1] : null;
    const next = idx >= 0 && idx < published.length - 1 ? published[idx + 1] : null;

    const related = published
      .filter((a) => a.id !== article.id && a.category === article.category)
      .slice(0, 3);
    const fallbackRelated =
      related.length > 0 ? related : published.filter((a) => a.id !== article.id).slice(0, 3);

    return { relatedArticles: fallbackRelated, prevArticle: prev, nextArticle: next };
  }, [article, articles, isAdmin]);

  const readingTimeEstimate = useMemo(() => {
    const wordCount = (unsealedBody || article?.summary || '').split(/\s+/).length;
    const mins = Math.max(1, Math.ceil(wordCount / 200));
    return `${mins} min read`;
  }, [unsealedBody, article]);

  const handleCopyShare = () => {
    if (typeof window === 'undefined') return;
    navigator.clipboard.writeText(window.location.href);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  if (!isAccessible || !article) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 text-center space-y-5">
        <h1 className="font-display text-3xl font-semibold text-[var(--text-primary)]">
          Article Not Found or Unpublished
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          The requested essay could not be found or is currently saved as an unpublished draft.
        </p>
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Insights &amp; Blog</span>
        </Link>
      </div>
    );
  }

  return (
    <>
      <SeoHead
        path={`/blog/${article.slug}`}
        title={article.seoTitle || article.title}
        description={article.seoDescription || article.summary}
        image={article.coverImage || ASSET_IMAGES.insightsCover}
        type="article"
      />

      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20 space-y-10">
        {/* Breadcrumb & Back Link */}
        <div className="flex flex-wrap items-center justify-between gap-4 text-xs font-medium text-[var(--text-secondary)]">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2">
            <Link to="/" className="hover:underline">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/blog" className="hover:underline">Insights</Link>
            <span aria-hidden="true">/</span>
            <span className="text-[var(--text-primary)] truncate max-w-[200px] sm:max-w-xs">
              {article.title}
            </span>
          </nav>
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Blog</span>
          </Link>
        </div>

        {/* Article Header */}
        <header className="space-y-5">
          <div className="text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-2 font-medium">
            <span className="text-[var(--accent-gold)]">{article.category}</span>
            <span aria-hidden="true">·</span>
            <span>By {article.author}</span>
            <span aria-hidden="true">·</span>
            <span>{article.publishedAt || 'Recent'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{readingTimeEstimate}</span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-semibold text-[var(--text-primary)] text-balance">
            {article.title}
          </h1>

          <p className="text-lg sm:text-xl text-[var(--text-secondary)] leading-relaxed">
            {article.summary}
          </p>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border-hairline)]">
            <div className="text-xs text-[var(--text-muted)]">
              {article.updatedAt ? 'Updated recently' : ''}
            </div>
            <button
              type="button"
              onClick={handleCopyShare}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)]"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-[var(--status-success-text)]" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Link Copied' : 'Share Article'}</span>
            </button>
          </div>
        </header>

        {/* Cover Image */}
        {article.coverImage && (
          <div className="aspect-[16/9] border border-[var(--border-hairline)] overflow-hidden bg-[var(--bg-surface)]">
            <SafeImage
              src={article.coverImage}
              alt={article.title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Body Content / Gated Lock */}
        {!canRead || unsealError ? (
          <div className="space-y-8 pt-4">
            {article.publicExcerpt && (
              <div className="prose max-w-none text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed border-b border-[var(--border-hairline)] pb-8">
                <p>{article.publicExcerpt}</p>
              </div>
            )}
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 space-y-3">
              <div className="inline-flex items-center gap-2 text-xs text-[var(--accent-gold)] font-medium">
                <Lock className="w-4 h-4" />
                <span>{unsealError || 'This article is protected behind email access. Unlock once for 30 days.'}</span>
              </div>
              <GatedUnlockCard />
            </div>
          </div>
        ) : loadingContent ? (
          <div className="space-y-4 py-12">
            <div className="h-5 bg-[var(--bg-surface)] w-full animate-pulse" />
            <div className="h-5 bg-[var(--bg-surface)] w-11/12 animate-pulse" />
            <div className="h-5 bg-[var(--bg-surface)] w-4/5 animate-pulse" />
            <div className="h-5 bg-[var(--bg-surface)] w-3/4 animate-pulse" />
          </div>
        ) : (
          <div className="space-y-10">
            <div className="prose max-w-none space-y-6 text-base sm:text-lg text-[var(--text-primary)] leading-relaxed whitespace-pre-line">
              {unsealedBody}
            </div>

            {Boolean(article.sealedAttachmentUrl) && (
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-medium">
                    Companion Download
                  </p>
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    {article.attachmentName || 'Download Article PDF Attachment'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={downloadingAttachment}
                  onClick={async () => {
                    setDownloadingAttachment(true);
                    try {
                      await downloadAuthorizedArticleAttachment(
                        article.id,
                        article.attachmentName || 'article-attachment.pdf',
                        isAdmin
                      );
                      trackEvent('resource_download', `/blog/${article.slug}`, article.id);
                    } catch (err) {
                      setUnsealError(
                        err instanceof Error ? err.message : 'Unable to download attachment.'
                      );
                    } finally {
                      setDownloadingAttachment(false);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-medium bg-[var(--accent-navy)] text-[var(--bg-canvas)] disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>{downloadingAttachment ? 'Preparing...' : 'Download Attachment'}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Prev / Next Article Navigation */}
        <div className="border-t border-b border-[var(--border-hairline)] py-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            {prevArticle ? (
              <Link
                to={`/blog/${prevArticle.slug}`}
                className="group flex flex-col space-y-1 p-3 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)] transition-colors"
              >
                <span className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider">Previous Article</span>
                <span className="text-xs font-medium text-[var(--text-primary)] group-hover:underline truncate">
                  ← {prevArticle.title}
                </span>
              </Link>
            ) : (
              <div />
            )}
          </div>
          <div>
            {nextArticle ? (
              <Link
                to={`/blog/${nextArticle.slug}`}
                className="group flex flex-col items-end space-y-1 p-3 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)] transition-colors text-right"
              >
                <span className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider">Next Article</span>
                <span className="text-xs font-medium text-[var(--text-primary)] group-hover:underline truncate">
                  {nextArticle.title} →
                </span>
              </Link>
            ) : (
              <div />
            )}
          </div>
        </div>

        {/* Related Articles Section */}
        {relatedArticles.length > 0 && (
          <div className="space-y-6 pt-6">
            <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
              Related Articles
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {relatedArticles.map((rel) => (
                <article
                  key={rel.id}
                  className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <p className="text-xs text-[var(--text-muted)]">{rel.category}</p>
                    <h3 className="font-display text-lg font-semibold text-[var(--text-primary)]">
                      <Link to={`/blog/${rel.slug}`} className="hover:underline">
                        {rel.title}
                      </Link>
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                      {rel.summary}
                    </p>
                  </div>
                  <div>
                    <Link
                      to={`/blog/${rel.slug}`}
                      className="text-xs font-medium underline underline-offset-4 text-[var(--text-primary)]"
                    >
                      Read Essay
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </article>
    </>
  );
}
