export interface Crash {
  /** Which safety net caught it. */
  caughtBy: 'screen' | 'code';
  name: string;
  message: string;
  stack: string;
  /** The components it happened inside. Only known when a screen failed to draw. */
  components: string;
  /** Milliseconds since the app's code started. */
  after: number;
}
