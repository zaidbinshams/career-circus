import { Award, FileText, Send, Users } from "lucide-react";

import type { Application } from "../types/application";

/** The four totals above the list. They ignore search and filters. */
export default function SectionMetrics({
    applications,
}: {
    applications: Application[];
}) {
    const count = (matches: (application: Application) => boolean) =>
        applications.filter(matches).length;

    const metrics = [
        {
            label: "Total applications",
            value: applications.length,
            icon: FileText,
        },
        {
            label: "Applied",
            value: count(({ status }) => status === "applied"),
            icon: Send,
        },
        {
            label: "Interviews",
            value: count(({ reachedStage }) => reachedStage === "interview"),
            icon: Users,
        },
        {
            label: "Offers",
            value: count(
                ({ status, reachedStage }) =>
                    status === "placed" || reachedStage === "offer",
            ),
            icon: Award,
        },
    ];

    return (
        <section className="metrics-grid" aria-label="Application summary">
            {metrics.map(({ label, value, icon: Icon }) => (
                <article className="metric-card" key={label}>
                    <div className="metric-icon">
                        <Icon size={18} strokeWidth={1.8} />
                    </div>
                    <div className="metric-content">
                        <p>{label}</p>
                        <strong>{value}</strong>
                    </div>
                </article>
            ))}
        </section>
    );
}
