const DoctorSessionsPage = () => {
    return (
        <div className="space-y-6">
            <div className="bg-sand-card p-6 md:p-8 rounded-card border border-sand-border shadow-soft">
                <h2 className="font-fraunces text-3xl font-bold text-charcoal">Communication sessions</h2>
                <p className="text-xs text-charcoal-muted mt-1">
                    Live communication sessions are not available in this workspace.
                </p>
            </div>

            <div className="bg-sand-card p-6 rounded-card border border-sand-border shadow-soft">
                <h3 className="font-fraunces text-xl font-bold text-charcoal">No sessions to display</h3>
                <p className="text-sm text-charcoal-muted mt-2">
                    Use the assigned-case intervention and follow-up workflow to record authorized human support.
                </p>
            </div>
        </div>
    );
};

export default DoctorSessionsPage;
