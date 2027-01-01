import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getResourcesForAudience, getResourcePath } from '../data/resources.js';

const VictimResourcesPage = () => {
    const [filter, setFilter] = useState('All');
    const resources = getResourcesForAudience('victim');
    const categories = ['All', ...new Set(resources.map((resource) => resource.category))];
    const filteredResources = filter === 'All'
        ? resources
        : resources.filter((resource) => resource.category === filter);

    return (
        <div className="space-y-6">
            <div className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft">
                <h2 className="font-fraunces text-3xl font-bold text-charcoal">Resource Library</h2>
                <p className="text-xs text-charcoal-muted mt-1">
                    Optional self-care guides and links to verified Indian support and information sources.
                </p>

                <div className="mt-6 flex flex-wrap gap-2">
                    {categories.map((category) => (
                        <button
                            key={category}
                            type="button"
                            onClick={() => setFilter(category)}
                            aria-pressed={filter === category}
                            className={`px-4 py-2 rounded-pill text-xs font-bold transition-all ${
                                filter === category
                                    ? 'bg-terracotta text-white shadow-paper'
                                    : 'bg-sand hover:bg-sand-hover text-charcoal border border-sand-border'
                            }`}
                        >
                            {category}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredResources.map((resource) => (
                    <article key={resource.id} className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft flex flex-col justify-between hover:border-sage transition-all">
                        <div>
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-2xl" aria-hidden="true">{resource.icon}</span>
                                <span className="text-[10px] font-bold uppercase tracking-wider bg-sage-light text-sage-dark px-2.5 py-1 rounded-pill">
                                    {resource.category} • {resource.readTime}
                                </span>
                            </div>
                            <h3 className="font-fraunces text-xl font-bold text-charcoal mb-2">{resource.title}</h3>
                            <p className="text-xs text-charcoal-muted leading-relaxed">{resource.description}</p>
                        </div>

                        <Link
                            to={getResourcePath('victim', resource.id)}
                            className="mt-6 bg-sand hover:bg-sand-hover text-charcoal font-bold text-xs py-2.5 px-4 rounded-pill border border-sand-border text-left flex justify-between items-center"
                        >
                            <span>Read Full Guide</span>
                            <span aria-hidden="true">→</span>
                        </Link>
                    </article>
                ))}
            </div>
        </div>
    );
};

export default VictimResourcesPage;
