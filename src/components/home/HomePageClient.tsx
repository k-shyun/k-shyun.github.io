'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import PublicationsList from '@/components/publications/PublicationsList';
import TextPage from '@/components/pages/TextPage';
import CardPage from '@/components/pages/CardPage';
import FormattedBibTeXText from '@/components/publications/FormattedBibTeXText';
import { getDisplayAuthors } from '@/lib/authorDisplay';
import type { SiteConfig } from '@/lib/config';
import { Publication } from '@/types/publication';
import { CardPageConfig, CvEntry, PublicationPageConfig, TextPageConfig } from '@/types/page';
import { useLocaleStore } from '@/lib/stores/localeStore';

export interface NewsLink {
  label: string;
  url: string;
}

export interface NewsItem {
  date: string;
  content: string;
  category?: string;
  detail?: string;
  links?: NewsLink[];
}

interface SectionConfig {
  id: string;
  type: 'markdown' | 'publications' | 'list';
  title?: string;
  source?: string;
  filter?: string;
  limit?: number;
  content?: string;
  publications?: Publication[];
  items?: NewsItem[];
}

type PageData =
  | { type: 'about'; id: string; sections: SectionConfig[] }
  | { type: 'publication'; id: string; config: PublicationPageConfig; publications: Publication[] }
  | { type: 'text'; id: string; config: TextPageConfig; content: string }
  | { type: 'card'; id: string; config: CardPageConfig };

export interface HomePageLocaleData {
  author: SiteConfig['author'];
  social: SiteConfig['social'];
  features: SiteConfig['features'];
  enableOnePageMode?: boolean;
  researchInterests?: string[];
  tagline?: string;
  education?: CvEntry[];
  experience?: CvEntry[];
  pagesToShow: PageData[];
}

interface HomePageClientProps {
  dataByLocale: Record<string, HomePageLocaleData>;
  defaultLocale: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Dot and label colour per news category (class names must stay literal for Tailwind).
const CATEGORY_COLORS: Record<string, { dot: string; text: string }> = {
  Paper: { dot: "bg-rose-600 dark:bg-rose-400", text: "text-rose-700 dark:text-rose-400" },
  Presentation: { dot: "bg-amber-600 dark:bg-amber-400", text: "text-amber-700 dark:text-amber-400" },
  Education: { dot: "bg-sky-600 dark:bg-sky-400", text: "text-sky-700 dark:text-sky-400" },
  Career: { dot: "bg-emerald-600 dark:bg-emerald-400", text: "text-emerald-700 dark:text-emerald-400" },
};
const DEFAULT_CATEGORY_COLOR = { dot: "bg-neutral-400", text: "text-neutral-500" };

function categoryColor(category?: string) {
  return (category && CATEGORY_COLORS[category]) || DEFAULT_CATEGORY_COLOR;
}

const sectionHeading = 'text-2xl font-serif font-bold text-primary';
const mutedText = 'text-neutral-600 dark:text-neutral-500';
const externalLink = 'hover:text-accent transition-colors';

function splitDate(date: string): { year: string; month: string } {
  const [year, monthPart] = date.split('-');
  const monthIndex = parseInt(monthPart || '', 10);
  return {
    year: year || '',
    month: monthIndex >= 1 && monthIndex <= 12 ? MONTHS[monthIndex - 1] : '',
  };
}

function Hero({ data }: { data: HomePageLocaleData }) {
  const { author, social } = data;
  const links: NewsLink[] = [
    { label: 'CV', url: '/cv' },
    ...(social.google_scholar ? [{ label: 'Google Scholar', url: social.google_scholar }] : []),
    ...(social.github ? [{ label: 'GitHub', url: social.github }] : []),
    ...(social.linkedin ? [{ label: 'LinkedIn', url: social.linkedin }] : []),
    ...(social.email ? [{ label: 'Email', url: `mailto:${social.email}` }] : []),
  ];

  return (
    <section className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between pb-10 border-b border-neutral-200 dark:border-neutral-800">
      <div className="max-w-xl">
        <p className="text-sm font-medium text-accent mb-2">
          {author.title}, {author.institution}
        </p>
        <h1 className="text-4xl sm:text-5xl font-serif font-bold text-primary mb-5">
          {author.name}
          <span className="text-accent">.</span>
        </h1>
        {data.tagline && (
          <p className="text-base leading-relaxed text-neutral-700 dark:text-neutral-600">{data.tagline}</p>
        )}
      </div>

      <div className="flex items-start gap-10 md:flex-shrink-0">
        <div className="md:pt-12">
          <p className={`text-xs mb-3 ${mutedText}`}>Elsewhere</p>
          <ul className="space-y-2 text-sm text-neutral-700 dark:text-neutral-600">
            {links.map((link) => (
              <li key={link.label}>
                {link.url.startsWith('/') ? (
                  <Link href={link.url} className={externalLink}>
                    {link.label} ↗
                  </Link>
                ) : (
                  <a
                    href={link.url}
                    target={link.url.startsWith('mailto:') ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    className={externalLink}
                  >
                    {link.label} ↗
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div className="w-32 h-40 rounded-xl overflow-hidden flex-shrink-0 bg-neutral-100 dark:bg-neutral-800">
          <Image
            src={author.avatar}
            alt={author.name}
            width={128}
            height={160}
            className="w-full h-full object-cover"
            priority
          />
        </div>
      </div>
    </section>
  );
}

function NewsTimeline({ items, title }: { items: NewsItem[]; title?: string }) {
  const [category, setCategory] = useState<string>('All');
  // Only the most recent year starts open; the rest open on click or via "Show all".
  const [openYears, setOpenYears] = useState<Record<string, boolean>>({});
  // Row opened by a tap/click (touch screens have no hover)
  const [openItem, setOpenItem] = useState<string | null>(null);

  const categories = useMemo(() => {
    const found = Array.from(new Set(items.map((item) => item.category).filter((c): c is string => Boolean(c))));
    return ['All', ...found];
  }, [items]);

  const groups = useMemo(() => {
    const visible = items.filter((item) => category === 'All' || item.category === category);
    const sorted = [...visible].sort((a, b) => b.date.localeCompare(a.date));
    const byYear: { year: string; items: NewsItem[] }[] = [];
    sorted.forEach((item) => {
      const { year } = splitDate(item.date);
      const last = byYear[byYear.length - 1];
      if (last && last.year === year) {
        last.items.push(item);
      } else {
        byYear.push({ year, items: [item] });
      }
    });
    return byYear;
  }, [items, category]);

  if (items.length === 0) return null;

  const allOpen = groups.every((group, groupIndex) => openYears[group.year] ?? groupIndex === 0);

  return (
    <section className="py-10 border-b border-neutral-200 dark:border-neutral-800">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h2 className={sectionHeading}>{title || 'News & notes'}</h2>
        {categories.length > 2 && (
          <div className="flex flex-wrap gap-2">
            {categories.map((name) => (
              <button
                key={name}
                onClick={() => setCategory(name)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  category === name
                    ? 'bg-accent/15 text-accent'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-500 hover:text-accent'
                }`}
              >
                {name !== "All" && (
                  <span className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 align-middle ${categoryColor(name).dot}`} />
                )}
                {name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-6">
        {groups.map((group, groupIndex) => {
          const isCollapsed = !(openYears[group.year] ?? groupIndex === 0);
          return (
            <div key={group.year}>
              <div className="flex items-center gap-3 mb-3">
                <span className="w-12 text-sm font-semibold text-primary">{group.year}</span>
                <span className="flex-1 border-t border-neutral-200 dark:border-neutral-800" />
                <button
                  onClick={() => setOpenYears((prev) => ({ ...prev, [group.year]: isCollapsed }))}
                  className={`text-xs ${mutedText} hover:text-accent transition-colors`}
                >
                  {group.items.length} {group.items.length === 1 ? 'item' : 'items'} {isCollapsed ? '▾' : '▴'}
                </button>
              </div>

              {!isCollapsed && (
                <ul className="space-y-1">
                  {group.items.map((item, index) => {
                    const itemKey = `${group.year}-${item.date}-${index}`;
                    const isOpen = openItem === itemKey;
                    return (
                    <li
                      key={itemKey}
                      tabIndex={0}
                      onClick={() => setOpenItem(isOpen ? null : itemKey)}
                      className={`group flex items-start gap-3 text-sm rounded-lg -mx-3 px-3 py-2 outline-none transition-colors cursor-pointer hover:bg-neutral-100 dark:hover:bg-neutral-800 [@media(hover:hover)]:focus-within:bg-neutral-100 dark:[@media(hover:hover)]:focus-within:bg-neutral-800 ${isOpen ? 'bg-neutral-100 dark:bg-neutral-800' : ''}`}
                    >
                      <span className={`w-12 flex-shrink-0 ${mutedText}`}>{splitDate(item.date).month}</span>
                      <span className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${categoryColor(item.category).dot}`} />
                      {item.category && (
                        <span className={`hidden sm:block w-20 flex-shrink-0 text-xs mt-0.5 ${categoryColor(item.category).text}`}>
                          {item.category}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="text-neutral-800 dark:text-neutral-700 font-medium">{item.content}</p>
                        {/* Details stay folded until the row is hovered/focused (mouse) or tapped (touch) */}
                        <div className={`grid transition-[grid-template-rows] duration-300 ease-out group-hover:grid-rows-[1fr] [@media(hover:hover)]:group-focus-within:grid-rows-[1fr] ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                          <div className="overflow-hidden">
                            {item.detail && <p className={`mt-1 text-xs ${mutedText}`}>{item.detail}</p>}
                            {item.links && item.links.length > 0 && (
                              <p className="mt-1 text-xs text-accent space-x-3" onClick={(e) => e.stopPropagation()}>
                                {item.links.map((link) => (
                                  <a
                                    key={link.label}
                                    href={link.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hover:underline"
                                  >
                                    {link.label} ↗
                                  </a>
                                ))}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      {groups.length > 1 && (
        <div className="mt-8 text-center">
          <button
            onClick={() =>
              setOpenYears(allOpen ? {} : groups.reduce<Record<string, boolean>>((acc, group) => ({ ...acc, [group.year]: true }), {}))
            }
            className="px-4 py-1.5 rounded-full border border-neutral-200 dark:border-neutral-800 text-sm text-neutral-700 dark:text-neutral-600 hover:text-accent hover:border-accent transition-colors"
          >
            {allOpen ? "Show less ▴" : "Show all ▾"}
          </button>
        </div>
      )}
    </section>
  );
}

function FeaturedResearch({
  publications,
  title,
  enableOnePageMode,
}: {
  publications: Publication[];
  title?: string;
  enableOnePageMode?: boolean;
}) {
  if (publications.length === 0) return null;

  return (
    <section className="py-10 border-b border-neutral-200 dark:border-neutral-800">
      <h2 className={sectionHeading}>{title || 'Featured research'}</h2>
      <Link
        href={enableOnePageMode ? '/#publications' : '/publications'}
        className={`inline-block mt-1 mb-6 text-sm ${mutedText} ${externalLink}`}
      >
        All publications →
      </Link>

      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {publications.map((pub) => {
          const paperUrl = pub.url || (pub.doi ? `https://doi.org/${pub.doi}` : undefined);
          const links: NewsLink[] = [
            ...(paperUrl ? [{ label: 'paper', url: paperUrl }] : []),
            ...(pub.project ? [{ label: 'project', url: pub.project }] : []),
            ...(pub.code ? [{ label: 'code', url: pub.code }] : []),
          ];
          const displayAuthors = getDisplayAuthors(pub.authors);

          return (
            <article key={pub.id} className="py-6 first:pt-0 last:pb-0">
              <p className="text-sm font-medium text-accent mb-1">{pub.venue || pub.journal || pub.conference}</p>
              <h3 className="text-lg font-semibold text-primary leading-snug mb-2">
                <FormattedBibTeXText nodes={pub.titleNodes} fallback={pub.title} />
              </h3>
              <p className={`text-sm mb-3 ${mutedText}`}>
                {displayAuthors.map((author, index) => (
                  <span key={index}>
                    <span className={author.isHighlighted ? 'font-semibold text-accent' : ''}>
                      {author.name}
                    </span>
                    {author.isCoAuthor && <sup>†</sup>}
                    {index < displayAuthors.length - 1 && ', '}
                  </span>
                ))}
              </p>
              {links.length > 0 && (
                <p className={`text-sm space-x-5 ${mutedText}`}>
                  {links.map((link) => (
                    <a
                      key={link.label}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={externalLink}
                    >
                      {link.label} ↗
                    </a>
                  ))}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function Focus({ interests }: { interests?: string[] }) {
  if (!interests || interests.length === 0) return null;

  return (
    <section className="py-10 border-b border-neutral-200 dark:border-neutral-800">
      <h2 className={`${sectionHeading} mb-6`}>Focus</h2>
      <ul className="grid gap-x-10 gap-y-3 sm:grid-cols-2">
        {interests.map((interest) => (
          <li key={interest} className="flex items-center gap-3 text-neutral-800 dark:text-neutral-700 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-accent flex-shrink-0" />
            {interest}
          </li>
        ))}
      </ul>
    </section>
  );
}

function EntryList({ title, entries, last }: { title: string; entries?: CvEntry[]; last?: boolean }) {
  if (!entries || entries.length === 0) return null;

  return (
    <section className={last ? "py-10" : "py-10 border-b border-neutral-200 dark:border-neutral-800"}>
      <h2 className={`${sectionHeading} mb-6`}>{title}</h2>
      <div className="space-y-8">
        {entries.map((entry, index) => (
          <div key={index} className="sm:flex sm:gap-6">
            <p className={`sm:w-40 flex-shrink-0 text-sm mb-1 sm:mb-0 sm:pt-0.5 ${mutedText}`}>{entry.date}</p>
            <div className="min-w-0">
              <h3 className="font-semibold text-primary">
                {entry.title}
                {entry.detail ? `, ${entry.detail}` : ''}
              </h3>
              {entry.organization && (
                <p className="text-sm text-neutral-800 dark:text-neutral-700">{entry.organization}</p>
              )}
              {entry.bullets && entry.bullets.length > 0 && (
                <ul className={`list-disc list-outside ml-5 mt-2 space-y-1 text-sm ${mutedText}`}>
                  {entry.bullets.map((bullet, bulletIndex) => (
                    <li key={bulletIndex}>{bullet}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function HomePageClient({ dataByLocale, defaultLocale }: HomePageClientProps) {
  const locale = useLocaleStore((state) => state.locale);
  const fallback = dataByLocale[defaultLocale] || Object.values(dataByLocale)[0];
  const data = dataByLocale[locale] || fallback;

  if (!data) {
    return null;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 bg-background min-h-screen"
    >
      <Hero data={data} />

      {data.pagesToShow.map((page) => (
        <div key={page.id} id={page.id} className="scroll-mt-24">
          {page.type === 'about' &&
            page.sections.map((section: SectionConfig) => {
              switch (section.type) {
                case 'markdown':
                  return section.content ? (
                    <section key={section.id} className="py-10 border-b border-neutral-200 dark:border-neutral-800">
                      <TextPage
                        config={{ type: 'text', title: section.title || '', source: '' }}
                        content={section.content}
                        embedded={true}
                      />
                    </section>
                  ) : null;
                case 'publications':
                  return (
                    <FeaturedResearch
                      key={section.id}
                      publications={section.publications || []}
                      title={section.title}
                      enableOnePageMode={data.enableOnePageMode}
                    />
                  );
                case 'list':
                  return <NewsTimeline key={section.id} items={section.items || []} title={section.title} />;
                default:
                  return null;
              }
            })}
          {page.type === 'publication' && (
            <div className="py-10">
              <PublicationsList config={page.config} publications={page.publications} embedded={true} />
            </div>
          )}
          {page.type === 'text' && (
            <div className="py-10">
              <TextPage config={page.config} content={page.content} embedded={true} />
            </div>
          )}
          {page.type === 'card' && (
            <div className="py-10">
              <CardPage config={page.config} embedded={true} />
            </div>
          )}
        </div>
      ))}

      <Focus interests={data.researchInterests} />
      <EntryList title="Experience" entries={data.experience} />
      <EntryList title="Education" entries={data.education} last={true} />
    </motion.div>
  );
}
