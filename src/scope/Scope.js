//------------------------------------------------------------------------------
// Bootstrap
//------------------------------------------------------------------------------

/**
 * Composes explicit API, session, and view dependencies when the document is ready.
 * Starts the client and restores any saved developer session.
 * @module ClientInitializer
 */
document.addEventListener("DOMContentLoaded", function() {
    var root = document.querySelector("[data-app]");
    var config = new runeclient.system.Config();
    var api = new runeclient.api.Api(config.apiBaseUrl);
    var session = new runeclient.session.Session(window.sessionStorage);
    var editor = root.querySelector("[data-editor]");
    var content = root.querySelector("[data-content]");
    var versions = root.querySelector("[data-versions-panel]");
    var creation = root.querySelector("[data-create-content]");
    var feedbackTemplate = /** @type {!HTMLTemplateElement} */ (document.querySelector("[data-feedback-template]"));
    var confirmation = new runeclient.view.Confirm((root.querySelector("[data-confirm]")));
    var discard = new runeclient.view.Confirm((root.querySelector("[data-discard]")));
    var changes = new runeclient.view.Changes(root, window, discard);
    
    var mainApp = new runeclient.system.Main(
        api,
        session,
        new runeclient.view.Login(
            root, 
            runeclient.view.Feedback.mount(root.querySelector('[data-feedback-slot="login"]'), feedbackTemplate)
        ),
        new runeclient.content.Content(
            api,
            new runeclient.view.Content(
                content,
                runeclient.view.Feedback.mount(content.querySelector("[data-feedback-slot]"), feedbackTemplate)
            ),
            session,
            confirmation
        ),
        new runeclient.game.Game(
            api, 
            session, 
            new runeclient.view.Game(
                editor, 
                new runeclient.view.Tags(editor.querySelector("[data-tags]")),
                changes,
                runeclient.view.Feedback.mount(editor.querySelector("[data-feedback-slot]"), feedbackTemplate)
            ),
            confirmation
        ),
        new runeclient.version.Versions(
            api, 
            session, 
            new runeclient.view.Versions(
                versions,
                changes,
                runeclient.view.Feedback.mount(versions.querySelector("[data-feedback-slot]"), feedbackTemplate)
            ),
            confirmation
        ),
        new runeclient.view.Navigation(root, confirmation),
        new runeclient.content.Creation(
            api, 
            session, 
            new runeclient.view.Create(
                creation,
                changes,
                runeclient.view.Feedback.mount(creation.querySelector("[data-feedback-slot]"), feedbackTemplate)
            )
        )
    );

    mainApp.start();
});
