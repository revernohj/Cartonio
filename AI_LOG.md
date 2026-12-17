# AI Log

## Activity 3: MVC Design

Refactored Cartonio into a front-end MVC structure. The rental model now owns the fleet, active category, per-card driver state, and pure calculation/validation helpers. The rental view owns DOM access, accessible rendering, and `en-PH` PHP/date formatting. The rental controller connects DOM events to model updates and view rendering. Added an HTML-only rental estimator and preserved the existing fleet filtering and card driver-toggle behavior. No backend or database was introduced.

## Activity 4: Code Review and Clean-Up

Reviewed and cleaned the MVC implementation without changing core Cartonio features. Removed the remaining stale Activity 3 reference, reduced view/controller coupling, moved display-rate preparation into the controller, and made estimator validation clear stale errors/results consistently. Refined estimator focus styles and retained existing responsive, currency, date, filter, driver-toggle, and accessibility behavior.
