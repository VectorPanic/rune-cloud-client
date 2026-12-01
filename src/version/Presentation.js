//------------------------------------------------------------------------------
// Static scope
//------------------------------------------------------------------------------

/**
 * Formats version metadata for the selector, summary and uploaded file rows.
 *
 * @namespace runeclient.version.Presentation
 */
runeclient.version.Presentation = {};

//------------------------------------------------------------------------------
// Public static types
//------------------------------------------------------------------------------

/**
 * @typedef {{
 *     publication: string,
 *     publicationLabel: string,
 *     stage: string,
 *     stageLabel: string,
 *     liveVersion: string,
 *     hasExecutable: boolean,
 *     state: string,
 *     title: string,
 *     detail: string
 * }}
 */
runeclient.version.Presentation.Summary;

/**
 * @typedef {{name: string, role: string, size: string, path: string}}
 */
runeclient.version.Presentation.FileRow;

//------------------------------------------------------------------------------
// Public static methods
//------------------------------------------------------------------------------

/**
 * Formats a version option using the same labels as the summary.
 *
 * @param {Object} version Loaded version metadata.
 * @param {?string} active Currently distributed version.
 * @param {string} kind Content collection.
 * @returns {string}
 */
runeclient.version.Presentation.optionLabel = function(version, active, kind) {
    var presentation = runeclient.version.Presentation;
    var stage = presentation.m_stage(version, kind);
    var publication = presentation.m_publication(version, active);
    return [version.version, presentation.m_label(stage), presentation.m_label(publication)].filter(Boolean).join(" · ");
};

/**
 * Describes publication, file readiness and the next step for one version.
 *
 * @param {Object} version Loaded version metadata.
 * @param {?string} active Currently distributed version.
 * @param {string} kind Content collection.
 * @returns {!runeclient.version.Presentation.Summary}
 */
runeclient.version.Presentation.create = function(version, active, kind) {
    var presentation = runeclient.version.Presentation;
    var publication = presentation.m_publication(version, active);
    var stage = presentation.m_stage(version, kind);
    var files = version.files || {};
    var hasExecutable = presentation.m_hasExecutable(files, kind);
    var next = presentation.m_next(publication, hasExecutable, kind === "games" && !files.icon);
    return {
        publication: publication,
        publicationLabel: presentation.m_label(publication),
        stage: stage,
        stageLabel: presentation.m_label(stage),
        liveVersion: active || "None active",
        hasExecutable: hasExecutable,
        state: next.state,
        title: next.title,
        detail: next.detail
    };
};

/**
 * Formats the uploaded file records without changing the catalog metadata.
 *
 * @param {!Object|!Array<!Object>} files Loaded version files.
 * @param {string} kind Content collection.
 * @returns {!Array<!runeclient.version.Presentation.FileRow>}
 */
runeclient.version.Presentation.fileRows = function(files, kind) {
    var presentation = runeclient.version.Presentation;
    return Object.keys(files).filter(function(key) {
        return Boolean(files[key]);
    }).map(function(key) {
        var file = files[key];
        return {
            name: file.filename || file.path || "Unnamed file",
            role: presentation.m_fileRole(file, key, kind),
            size: presentation.m_fileSize(file.size),
            path: typeof file.path === "string" ? file.path : ""
        };
    });
};

//------------------------------------------------------------------------------
// Private static methods
//------------------------------------------------------------------------------

/**
 * Resolves the selected version's publication state against the live library.
 *
 * @param {Object} version Loaded version metadata.
 * @param {?string} active Currently distributed version.
 * @returns {string}
 * @private
 */
runeclient.version.Presentation.m_publication = function(version, active) {
    if (version.version === active) return "active";
    return version["published"] ? "published" : "draft";
};

/**
 * Returns a supported development stage for a game version.
 *
 * @param {Object} version Loaded version metadata.
 * @param {string} kind Content collection.
 * @returns {string}
 * @private
 */
runeclient.version.Presentation.m_stage = function(version, kind) {
    var stage = version.stage;
    return kind === "games" && ["alpha", "beta", "gold"].indexOf(stage) !== -1 ? stage : "";
};

/**
 * Capitalizes a known state for display.
 *
 * @param {string} value Validated state or stage.
 * @returns {string}
 * @private
 */
runeclient.version.Presentation.m_label = function(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
};

/**
 * Checks the uploaded file records for a nonempty executable.
 *
 * @param {!Object|!Array<!Object>} files Loaded version files.
 * @param {string} kind Content collection.
 * @returns {boolean}
 * @private
 */
runeclient.version.Presentation.m_hasExecutable = function(files, kind) {
    if (kind === "games") return !!(files.game && files.game.size > 0);
    return Array.isArray(files) && files.some(function(file) {
        return runeclient.version.Presentation.m_isScreensaverScript(file) && file.size > 0;
    });
};

/**
 * Recognizes executable paths in the screensaver file list.
 *
 * @param {?Object} file Loaded screensaver file metadata.
 * @returns {boolean}
 * @private
 */
runeclient.version.Presentation.m_isScreensaverScript = function(file) {
    return Boolean(file && typeof file.path === "string" && /\.js$/i.test(file.path));
};

/**
 * Names a file's role using its catalog key or screensaver path.
 *
 * @param {Object} file Loaded file metadata.
 * @param {string} key File map key or list index.
 * @param {string} kind Content collection.
 * @returns {string}
 * @private
 */
runeclient.version.Presentation.m_fileRole = function(file, key, kind) {
    if (kind === "games") {
        if (key === "game") return "Game executable";
        if (key === "icon") return "Cover atlas";
    }
    if (kind === "screensavers" && runeclient.version.Presentation.m_isScreensaverScript(file)) {
        return "Screensaver executable";
    }
    return "Release asset";
};

/**
 * Formats byte counts with binary units used for larger files.
 *
 * @param {*} size Uploaded size in bytes.
 * @returns {string}
 * @private
 */
runeclient.version.Presentation.m_fileSize = function(size) {
    if (typeof size !== "number" || !isFinite(size) || size < 0) return "Size unavailable";
    if (size < 1024) return size + (size === 1 ? " byte" : " bytes");
    var units = ["KiB", "MiB", "GiB", "TiB"];
    var unit = 0;
    var amount = size / 1024;
    while (amount >= 1024 && unit < units.length - 1) {
        amount /= 1024;
        unit++;
    }
    return Number(amount.toFixed(1)) + " " + units[unit];
};

/**
 * Describes the next action without changing publication or upload rules.
 *
 * @param {string} publication Publication state of the selected version.
 * @param {boolean} hasExecutable Whether the executable is uploaded.
 * @param {boolean} offerAtlas Whether an optional game atlas can be added.
 * @returns {{state: string, title: string, detail: string}}
 * @private
 */
runeclient.version.Presentation.m_next = function(publication, hasExecutable, offerAtlas) {
    if (publication === "active") {
        return {state: "active", title: "Version is live", detail: "Republish to distribute updated metadata."};
    }
    if (publication === "published") {
        return {state: "published", title: "Previously published", detail: "Republish this version to make it active again."};
    }
    if (!hasExecutable) {
        return {state: "upload", title: "Upload JavaScript", detail: "Choose a JavaScript (.js) file below and select Upload files."};
    }
    return {
        state: "ready",
        title: "Ready to publish",
        detail: "Saved metadata is validated when you publish." +
            (offerAtlas ? " A 442 × 884 PNG icon atlas is optional." : "")
    };
};
