import { useState } from 'react';

const VictimResourcesPage = () => {
    const [filter, setFilter] = useState('All');

    const resources = [
        {
            title: '5-4-3-2-1 Sensory Grounding Technique',
            category: 'Grounding',
            readTime: '3 min read',
            description: 'A simple step-by-step method to pull your mind back from acute anxiety or flashbacks by engaging your 5 senses.',
            icon: '🌿'
        },
        {
            title: 'Navigating Sleep Disturbance & Night Terrors',
            category: 'Sleep',
            readTime: '5 min read',
            description: 'Trauma-informed sleep hygiene tactics to restore a peaceful bedtime environment and handle nocturnal panic.',
            icon: '🌙'
        },
        {
            title: 'Understanding Legal Protections & Confidentiality',
            category: 'Legal',
            readTime: '6 min read',
            description: 'A plain-language guide on your anonymous rights, mandatory reporting boundaries, and protection orders.',
            icon: '⚖️'
        },
        {
            title: 'Box Breathing for Acute Nervous System Regulation',
            category: 'Anxiety',
            readTime: '2 min exercise',
            description: 'Learn the 4x4 Navy SEAL technique to immediately lower cortisol and bring heart rate back to baseline.',
            icon: '🫁'
        },
        {
            title: 'Building a Safe Exit Plan at Your Pace',
            category: 'Safety',
            readTime: '7 min read',
            description: 'Actionable steps for creating a confidential emergency kit, secure communication channels, and safe housing options.',
            icon: '🛡️'
        }
    ];

    const filteredResources = filter === 'All' 
        ? resources 
        : resources.filter(r => r.category === filter);

    return (
        <div className="space-y-6">
            <div className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft">
                <h2 className="font-fraunces text-3xl font-bold text-charcoal">Resource Library</h2>
                <p className="text-xs text-charcoal-muted mt-1">
                    Curated trauma-informed guides, grounding blueprints, and legal safety information.
                </p>

                {/* Filter Pill Buttons */}
                <div className="mt-6 flex flex-wrap gap-2">
                    {['All', 'Grounding', 'Sleep', 'Anxiety', 'Legal', 'Safety'].map((cat) => (
                        <button
                            key={cat}
                            onClick={() => setFilter(cat)}
                            className={`px-4 py-2 rounded-pill text-xs font-bold transition-all ${
                                filter === cat
                                    ? 'bg-terracotta text-white shadow-paper'
                                    : 'bg-sand hover:bg-sand-hover text-charcoal border border-sand-border'
                            }`}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            </div>

            {/* Resources Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredResources.map((res, index) => (
                    <div key={index} className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft flex flex-col justify-between hover:border-sage transition-all">
                        <div>
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-2xl">{res.icon}</span>
                                <span className="text-[10px] font-bold uppercase tracking-wider bg-sage-light text-sage-dark px-2.5 py-1 rounded-pill">
                                    {res.category} • {res.readTime}
                                </span>
                            </div>
                            <h3 className="font-fraunces text-xl font-bold text-charcoal mb-2">{res.title}</h3>
                            <p className="text-xs text-charcoal-muted leading-relaxed">{res.description}</p>
                        </div>

                        <button 
                            onClick={() => alert(`Opening "${res.title}"... This resource is confidential.`)}
                            className="mt-6 bg-sand hover:bg-sand-hover text-charcoal font-bold text-xs py-2.5 px-4 rounded-pill border border-sand-border text-left flex justify-between items-center"
                        >
                            <span>Read Full Guide</span>
                            <span>→</span>
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default VictimResourcesPage;
