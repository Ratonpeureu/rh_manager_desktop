import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, User, AlertTriangle } from "lucide-react";
import { Header } from "@/components/home_components/sections/Header";
import { Footer } from "@/components/home_components/sections/footer";
import { getBlogArticle, type BlogArticleDetail } from "@/lib/api";
import { ShareBar } from "../sections/ShareBar";
import { ArticleSuggestions } from "../sections/ArticleSuggestions";
import { tt } from '@/i18n/translate';
import { appLocale } from '@/i18n/format';

function formatDate(iso: string | null) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(appLocale(), {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function ArticlePage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<BlogArticleDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setArticle(null);
    setError(null);

    getBlogArticle(slug)
      .then((data) => {
        if (!cancelled) setArticle(data);
      })
      .catch((e: any) => {
        if (!cancelled) setError(e?.message || tt("Article introuvable"));
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  // Titre / description mis à jour pour le partage & le prerender
  useEffect(() => {
    if (!article) return;
    document.title = `${article.titre} — RH Manager`;

    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", article.chapo);

    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute(
      "href",
      `https://rhmanager.site/actualites/${article.slug}`,
    );
  }, [article]);

  const shareUrl = article
    ? `https://rhmanager.site/actualites/${article.slug}`
    : "";

  return (
    <div
      {...(article || error ? { "data-prerender-ready": "" } : {})}
      className="min-h-screen w-full bg-ink-50 text-ink-900"
    >
      <Header />

      <main className="max-w-3xl mx-auto px-6 py-20">
        <Link
          to="/actualites"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink-600 hover:text-ink-900 transition-colors mb-8"
        >
          <ArrowLeft className="h-4 w-4" />{tt("Tous les articles")}</Link>

        {error && (
          <div className="panel p-6 flex items-start gap-3 border-s-4 border-s-rose-500">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-ink-900">{tt("Article indisponible")}</div>
              <p className="text-sm text-ink-600">{error}</p>
            </div>
          </div>
        )}

        {!article && !error && (
          <div className="space-y-4">
            <div className="h-3 w-24 bg-ink-100 rounded animate-pulse" />
            <div className="h-10 w-full bg-ink-100 rounded animate-pulse" />
            <div className="h-10 w-2/3 bg-ink-100 rounded animate-pulse" />
            <div className="h-64 w-full bg-ink-100 rounded animate-pulse mt-8" />
          </div>
        )}

        {article && (
          <div className="relative">
            {/* Rail de partage collant — grands écrans uniquement */}
            <aside
              aria-label={tt("Partager cet article")}
              className="hidden xl:block absolute top-0 -start-24 h-full"
            >
              <ShareBar variant="rail" url={shareUrl} titre={article.titre} />
            </aside>

            <article>
              {article.categorie && (
                <div className="label-micro">{article.categorie}</div>
              )}

              <h1 className="font-display text-4xl md:text-5xl text-ink-900 tracking-tight leading-[1.1] mb-4">
                {article.titre}
              </h1>

              <p className="text-lg text-ink-600 leading-relaxed mb-6">
                {article.chapo}
              </p>

              <div className="flex flex-wrap items-center gap-4 pb-8 mb-8 border-b border-ink-200 text-xs text-ink-500">
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" />
                  {article.auteur}
                </span>
                {formatDate(article.date) && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDate(article.date)}
                  </span>
                )}
              </div>

              <div
                className="prose-article text-ink-700 leading-relaxed"
                dangerouslySetInnerHTML={{ __html: article.contenu_html }}
              />

              {article.tags && article.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-10 pt-8 border-t border-ink-200">
                  {article.tags.map((t) => (
                    <span key={t} className="tag">
                      {t}
                    </span>
                  ))}
                </div>
              )}

              {/* Barre de partage en fin d'article — écrans < xl */}
              <div className="xl:hidden">
                <ShareBar url={shareUrl} titre={article.titre} />
              </div>
            </article>

            {slug && <ArticleSuggestions key={slug} slug={slug} />}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default ArticlePage;