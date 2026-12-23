import { Pencil, Trash2 } from "lucide-react";

import { isSampleApplication } from "../data/sampleApplications";
import type { Application } from "../types/application";
import { formatCompensation } from "../utils/compensation";
import { formatLabel } from "../utils/labels";
import { StageProgress, StatusPill } from "./ApplicationProgress";

type ActionProps = {
    onEdit: (application: Application) => void;
    onDelete: (application: Application) => void;
};

type RowProps = ActionProps & { application: Application };
type ListProps = ActionProps & { applications: Application[] };

function AddedDate({ value }: { value: string }) {
    return (
        <time className="added-date" dateTime={value}>
            {new Intl.DateTimeFormat("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
            }).format(new Date(value))}
        </time>
    );
}

function SampleBadge({ application }: { application: Application }) {
    if (!isSampleApplication(application)) return null;

    return <span className="sample-badge">Sample</span>;
}

function ApplicationActions({ application, onEdit, onDelete }: RowProps) {
    return (
        <div className="application-actions">
            <button
                type="button"
                className="icon-action-button"
                aria-label={`Edit ${application.companyName}`}
                title="Edit application"
                onClick={() => onEdit(application)}
            >
                <Pencil size={16} />
            </button>

            <button
                type="button"
                className="icon-action-button"
                aria-label={`Delete ${application.companyName}`}
                title="Delete application"
                onClick={() => onDelete(application)}
            >
                <Trash2 size={16} />
            </button>
        </div>
    );
}

function TableRow({ application, onEdit, onDelete }: RowProps) {
    const { stipend, ctc, currency } = application;

    return (
        <tr>
            <td>
                <div className="company-cell">
                    <span className="company-name">
                        {application.companyName}
                        <SampleBadge application={application} />
                    </span>
                    <span className="role-name">{application.role}</span>
                </div>
            </td>
            <td>{formatLabel(application.roleType)}</td>
            <td className="compensation-cell">
                {formatCompensation(stipend, "stipend", currency)}
            </td>
            <td className="compensation-cell">
                {formatCompensation(ctc, "ctc", currency)}
            </td>
            <td>
                <StatusPill status={application.status} />
            </td>
            <td>
                <StageProgress application={application} />
            </td>
            <td>
                <AddedDate value={application.createdAt} />
            </td>
            <td>
                <ApplicationActions
                    application={application}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            </td>
        </tr>
    );
}

export function ApplicationsTable({
    applications,
    onEdit,
    onDelete,
}: ListProps) {
    return (
        <div className="table-scroll">
            <table className="applications-table">
                <thead>
                    <tr>
                        <th scope="col">Company / Role</th>
                        <th scope="col">Role type</th>
                        <th scope="col">Stipend</th>
                        <th scope="col">CTC</th>
                        <th scope="col">Status</th>
                        <th scope="col">Stage</th>
                        <th scope="col">Added</th>
                        <th scope="col">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {applications.map((application) => (
                        <TableRow
                            key={application.id}
                            application={application}
                            onEdit={onEdit}
                            onDelete={onDelete}
                        />
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function ApplicationCard({ application, onEdit, onDelete }: RowProps) {
    const { stipend, ctc, currency } = application;

    return (
        <article className="application-card">
            <div className="application-card-heading">
                <div>
                    <h3>
                        {application.companyName}
                        <SampleBadge application={application} />
                    </h3>
                    <p className="role-name">{application.role}</p>
                    <p className="role-name">
                        {formatLabel(application.roleType)}
                    </p>
                </div>
                <AddedDate value={application.createdAt} />
            </div>

            <div className="card-tags">
                <StatusPill status={application.status} />
                <StageProgress application={application} />
            </div>

            <div className="card-compensation">
                <div>
                    <span>Stipend</span>
                    <strong>
                        {formatCompensation(stipend, "stipend", currency)}
                    </strong>
                </div>
                <div>
                    <span>CTC</span>
                    <strong>{formatCompensation(ctc, "ctc", currency)}</strong>
                </div>
            </div>

            <div className="application-card-actions">
                <ApplicationActions
                    application={application}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            </div>
        </article>
    );
}

export function ApplicationCards({
    applications,
    onEdit,
    onDelete,
}: ListProps) {
    return (
        <div className="application-grid">
            {applications.map((application) => (
                <ApplicationCard
                    key={application.id}
                    application={application}
                    onEdit={onEdit}
                    onDelete={onDelete}
                />
            ))}
        </div>
    );
}
