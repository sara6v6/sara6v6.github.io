# Cultured Milk Studio

The studio uses plain JavaScript, SVG and browser Pointer Events.

- [gestures.js](gestures.js) converts pointer coordinates with the inverse SVG screen transform. The gesture keeps the pickup state, displacement and angle. Release preserves the current transfer. Cancellation restores the gesture baseline.
- [model.js](model.js) defines bounded transfer increments and qualitative sample appearance. Transfer units describe interaction progress. They do not measure flow, microbial growth or fermentation.
- [art.js](art.js) draws the vessels, workbench and optical scene. The lens shows a conceptual representation of the specimen.
- [app.js](app.js) owns preparation, conditions, independent observation records, journal, local storage, JSON download and print. The studio stores recent actions locally. User text stays in the browser unless the learner exports it.

Use the accessible workbench controls to complete the experiment with the keyboard. Open Compare after saving a specimen and change one condition to create a second record. Open Science Journal to read, edit, print or export observations.

The paired bottle demonstration in the portfolio article has its own state. Explicitly capturing an article reading uses tab-scoped session storage, independently of the learning journal.
