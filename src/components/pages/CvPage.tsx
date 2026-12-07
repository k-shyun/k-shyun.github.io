'use client';

import { motion } from 'framer-motion';
import { CvPageConfig } from '@/types/page';

interface CvPageProps {
    config: CvPageConfig;
}

export default function CvPage({ config }: CvPageProps) {
    const sections = config.sections || [];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="lg:grid lg:grid-cols-[150px_minmax(0,1fr)] lg:gap-10"
        >
            {/* Section index */}
            <nav className="mb-8 lg:mb-0">
                <ul className="flex flex-wrap gap-x-5 gap-y-2 lg:flex-col lg:gap-3 lg:sticky lg:top-24 text-sm">
                    {sections.map((section) => (
                        <li key={section.id}>
                            <a
                                href={`#${section.id}`}
                                className="text-neutral-600 dark:text-neutral-500 hover:text-accent transition-colors"
                            >
                                {section.title}
                            </a>
                        </li>
                    ))}
                </ul>
            </nav>

            <div>
                <h1 className="text-4xl font-serif font-bold text-primary mb-10">{config.title}</h1>

                {sections.map((section) => (
                    <section key={section.id} id={section.id} className="mb-12 scroll-mt-24">
                        <h2 className="text-2xl font-serif font-bold text-primary border-b border-neutral-200 dark:border-neutral-800 pb-2 mb-6">
                            {section.title}
                        </h2>

                        <div className="space-y-8">
                            {(section.entries || []).map((entry, index) => (
                                <div
                                    key={`${section.id}-${index}`}
                                    className="sm:flex sm:items-start sm:justify-between sm:gap-6"
                                >
                                    <div className="min-w-0">
                                        <h3 className="text-lg font-semibold text-primary leading-snug">{entry.title}</h3>
                                        {entry.organization && (
                                            <p className="text-neutral-800 dark:text-neutral-700 font-medium">
                                                {entry.organization}
                                            </p>
                                        )}
                                        {entry.detail && (
                                            <p className="text-neutral-600 dark:text-neutral-500">{entry.detail}</p>
                                        )}
                                        {entry.bullets && entry.bullets.length > 0 && (
                                            <ul className="list-disc list-outside ml-5 mt-2 space-y-1 text-neutral-700 dark:text-neutral-600">
                                                {entry.bullets.map((bullet, bulletIndex) => (
                                                    <li key={bulletIndex}>{bullet}</li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                    {(entry.date || entry.location) && (
                                        <div className="mt-2 sm:mt-0 sm:text-right flex-shrink-0 text-sm text-neutral-600 dark:text-neutral-500">
                                            {entry.date && <p className="font-medium whitespace-nowrap">{entry.date}</p>}
                                            {entry.location && <p className="whitespace-nowrap">{entry.location}</p>}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>
                ))}
            </div>
        </motion.div>
    );
}
