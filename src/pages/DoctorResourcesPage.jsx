import React from 'react';

const DoctorResourcesPage = () => {
    return (
        <div className="space-y-6">
            <div className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft">
                <h2 className="font-fraunces text-3xl font-bold text-charcoal">Clinical Tools & Worksheets</h2>
                <p className="text-xs text-charcoal-muted mt-1">
                    Standardized trauma-informed worksheets to share directly into patient chats.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                    { title: 'PCL-5 Trauma Assessment Scale', type: 'Clinical Scale' },
                    { title: 'Grounding & Somatic De-escalation Protocol', type: 'Worksheet' },
                    { title: 'Safety Planning Blueprint (ISO standard)', type: 'PDF Tool' },
                    { title: 'Cognitive Restructuring for Flashbacks', type: 'Guide' }
                ].map((doc, idx) => (
                    <div key={idx} className="bg-sand-card p-5 rounded-card border border-sand-border shadow-soft flex items-center justify-between">
                        <div>
                            <div className="text-xs font-bold text-charcoal">{doc.title}</div>
                            <div className="text-[10px] text-sage-dark font-bold uppercase">{doc.type}</div>
                        </div>
                        <button className="bg-sand hover:bg-sand-hover text-charcoal px-3 py-1.5 rounded-pill text-xs font-bold border border-sand-border">
                            Share
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default DoctorResourcesPage;
