import { Link } from 'react-router-dom';
import { getResourcesForAudience, getResourcePath } from '../data/resources.js';

const DoctorResourcesPage = () => {
    const resources = getResourcesForAudience('doctor');

    return (
        <div className="space-y-6">
            <div className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft">
                <h2 className="font-fraunces text-3xl font-bold text-charcoal">Support Resource Library</h2>
                <p className="text-xs text-charcoal-muted mt-1">
                    Verified reference material for sharing information and finding support pathways.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {resources.map((resource) => (
                    <article key={resource.id} className="bg-sand-card p-5 rounded-card border border-sand-border shadow-soft flex flex-col justify-between">
                        <div>
                            <div className="text-xs font-bold text-charcoal">{resource.title}</div>
                            <div className="text-[10px] text-sage-dark font-bold uppercase mt-1">{resource.category} • {resource.readTime}</div>
                            <p className="text-xs text-charcoal-muted leading-relaxed mt-3">{resource.description}</p>
                        </div>
                        <Link
                            to={getResourcePath('doctor', resource.id)}
                            className="mt-4 inline-flex w-fit bg-sand hover:bg-sand-hover text-charcoal px-3 py-2 rounded-pill text-xs font-bold border border-sand-border"
                        >
                            Read Full Guide
                        </Link>
                    </article>
                ))}
            </div>
        </div>
    );
};

export default DoctorResourcesPage;
