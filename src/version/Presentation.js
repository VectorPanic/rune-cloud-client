//------------------------------------------------------------------------------
// Static scope
//------------------------------------------------------------------------------

/**
 * Formats version metadata for the selector and the selected version summary.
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
        return file && typeof file.path === "string" && /\.js$/i.test(file.path) && file.size > 0;
    });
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
