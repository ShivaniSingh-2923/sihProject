import { Link, useParams } from 'react-router-dom';
import { getResourceForAudience } from '../data/resources.js';

const formatDate = (date) => new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
}).format(new Date(`${date}T00:00:00Z`));

const ResourceArticlePage = ({ audience }) => {
    const { resourceId } = useParams();
    const resource = getResourceForAudience(audience, resourceId);

    if (!resource) {
        return (
            <section className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft">
                <h1 className="font-fraunces text-2xl font-bold text-charcoal">Resource not found</h1>
                <p className="text-sm text-charcoal-muted mt-2">This guide may have been moved or is not available for this account.</p>
                <Link to={`/${audience}/resources`} className="inline-block mt-5 text-sm font-bold text-terracotta hover:underline">Back to resources</Link>
            </section>
        );
    }

    return (
        <article className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft">
            <Link to={`/${audience}/resources`} className="text-xs font-bold text-terracotta hover:underline">← Back to resources</Link>
            <header className="mt-5 pb-5 border-b border-sand-border">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-sage-light text-sage-dark px-2.5 py-1 rounded-pill">{resource.category}</span>
                    <span className="text-xs text-charcoal-muted">{resource.readTime}</span>
                </div>
                <h1 className="font-fraunces text-3xl font-bold text-charcoal mt-3">{resource.title}</h1>
                <p className="text-sm text-charcoal-muted mt-2">{resource.description}</p>
            </header>

            <div className="max-w-3xl py-5 space-y-6">
                {resource.sections.map((section) => (
                    <section key={section.heading}>
                        <h2 className="font-fraunces text-xl font-bold text-charcoal">{section.heading}</h2>
                        <div className="mt-2 space-y-3">
                            {section.paragraphs.map((paragraph) => (
                                <p key={paragraph} className="text-sm text-charcoal leading-7">{paragraph}</p>
                            ))}
                        </div>
                    </section>
                ))}
            </div>

            <footer className="pt-5 border-t border-sand-border space-y-2">
                <p className="text-xs font-bold text-charcoal">Source{resource.sources.length === 1 ? '' : 's'}</p>
                <ul className="space-y-1">
                    {resource.sources.map((source) => (
                        <li key={source.name} className="text-xs text-charcoal-muted">
                            {source.url ? (
                                <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-terracotta hover:underline">
                                    {source.name} (official source)
                                </a>
                            ) : source.name}
                        </li>
                    ))}
                </ul>
                <p className="text-xs text-charcoal-muted">Last checked: {formatDate(resource.lastChecked)}</p>
            </footer>
        </article>
    );
};

export default ResourceArticlePage;
