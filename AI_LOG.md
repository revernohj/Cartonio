# AI Log

## Activity 3: MVC Design

Refactored Cartonio into a front-end MVC structure. The rental model now owns the fleet, active category, per-card driver state, and pure calculation/validation helpers. The rental view owns DOM access, accessible rendering, and `en-PH` PHP/date formatting. The rental controller connects DOM events to model updates and view rendering. Added an HTML-only rental estimator and preserved the existing fleet filtering and card driver-toggle behavior. No backend or database was introduced.
