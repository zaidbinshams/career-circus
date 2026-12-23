import {
    BadgeCheck,
    Ban,
    CircleDashed,
    CircleX,
    Minus,
    Send,
    type LucideIcon,
} from "lucide-react";

import type { Application } from "../types/application";
import { formatLabel } from "../utils/labels";

import "./ApplicationProgress.css";

type Status = NonNullable<Application["status"]>;

/** Each status has its own icon, so colour is never the only clue. */
const STATUS_ICONS: Record<Status, LucideIcon> = {
    applied: Send,
    placed: BadgeCheck,
    "not-placed": CircleX,
    "not-applied": CircleDashed,
    "not-eligible": Ban,
};

export function StatusPill({ status }: { status: Status | null }) {
    const Icon = status === null ? Minus : STATUS_ICONS[status];

    return (
        <span className={`status-pill status-pill--${status ?? "unset"}`}>
            <Icon size={14} aria-hidden="true" />
            {formatLabel(status)}
        </span>
    );
}

/** The stages in order. Off-campus applications have no PPT. */
const STAGE_STEPS: Record<Application["section"], string[]> = {
    "college-placement": ["screening", "ppt", "oa", "interview", "offer"],
    "off-campus": ["screening", "oa", "interview", "offer"],
};

/** Shows the stage name with one bar for each stage reached so far. */
export function StageProgress({ application }: { application: Application }) {
    const { section, reachedStage } = application;
    const steps = STAGE_STEPS[section];

    // "Nothing" is not in the list, so it gives 0 filled bars.
    const reachedCount =
        reachedStage === null ? 0 : steps.indexOf(reachedStage) + 1;

    return (
        <span className="stage-progress">
            {formatLabel(reachedStage)}

            {reachedStage !== null && (
                <span className="stage-progress__bars" aria-hidden="true">
                    {steps.map((step, index) => (
                        <span
                            key={step}
                            className={
                                index < reachedCount
                                    ? "stage-progress__bar stage-progress__bar--reached"
                                    : "stage-progress__bar"
                            }
                        />
                    ))}
                </span>
            )}
        </span>
    );
}
