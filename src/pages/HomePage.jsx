import { motion } from 'motion/react';
import ShellStateGate from '../components/ShellStateGate';
import {
  HeroAtmosphere,
  HourlyPreviewChart,
  OutlookBriefing,
  SolarArcPanel,
  SummaryCards,
} from '../components/dashboard';

/**
 * Primary ATMOS Live Weather Dashboard (/).
 * Communicates current conditions, feels-like, dynamic icon/backdrop, solar cycle,
 * specialized summary instruments, 24h trajectory, and 5-day outlook immediately.
 */
export default function HomePage() {
  return (
    <ShellStateGate>
      <motion.div
        className="atmos-section"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      >
        <div className="atmos-split-grid">
          <HeroAtmosphere />
          <SolarArcPanel />
        </div>

        <SummaryCards />

        <HourlyPreviewChart />

        <OutlookBriefing limit={5} />
      </motion.div>
    </ShellStateGate>
  );
}
