import { useState } from "react";
import { Download } from "lucide-react";

import {
    deleteUnreadableBackup,
    readUnreadableBackup,
} from "../utils/applicationStorage";
import { downloadFile } from "../utils/downloadFile";

/** Shown when saved entries could not be read and were set aside. */
export default function UnreadableNotice() {
    const [entries, setEntries] = useState(readUnreadableBackup);
    const [hasDownloaded, setHasDownloaded] = useState(false);

    if (entries.length === 0) return null;

    function handleDownload() {
        const text = JSON.stringify(entries, null, 2);

        downloadFile(
            new Blob([text], { type: "application/json" }),
            "career-circus-unreadable-entries.json",
        );
        setHasDownloaded(true);
    }

    function handleDelete() {
        if (deleteUnreadableBackup()) setEntries([]);
    }

    return (
        <div className="backup-notice" role="status">
            <p>
                <strong>Some saved data could not be read.</strong> It is not in
                your list, but a backup is kept in this browser. Download it to
                see what is missing.
            </p>
            <div className="backup-notice__actions">
                <button
                    className="button button--secondary"
                    type="button"
                    onClick={handleDownload}
                >
                    <Download size={16} />
                    Download backup
                </button>

                {/* Offered only after a download, so nothing is lost by accident. */}
                {hasDownloaded && (
                    <button
                        className="button button--secondary"
                        type="button"
                        onClick={handleDelete}
                    >
                        Delete backup
                    </button>
                )}
            </div>
        </div>
    );
}
