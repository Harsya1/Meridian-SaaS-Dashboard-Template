import React from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { useOperations } from '../../context/OperationsContext';
import { TrackingStepperList } from '../ops/TrackingStepperList';
import { SatelliteMaritimeMap } from '../map/SatelliteMaritimeMap';

export const SplitTrackingWorkspace: React.FC = () => {
  const { layout, setSplitPanePct } = useOperations();

  return (
    <div className="h-full w-full overflow-hidden">
      <Group
        orientation="horizontal"
        defaultLayout={{
          'split-list': layout.splitPanePct,
          'split-map': 100 - layout.splitPanePct,
        }}
        onLayoutChanged={(nextLayout, meta) => {
          if (meta.isUserInteraction && typeof nextLayout['split-list'] === 'number') {
            setSplitPanePct(nextLayout['split-list']);
          }
        }}
        className="h-full w-full"
      >
        <Panel id="split-list" minSize="22%" maxSize="48%">
          <TrackingStepperList />
        </Panel>

        <Separator className="group relative flex w-2.5 items-center justify-center border-x border-[var(--mrd-border)] bg-[var(--mrd-canvas)] transition hover:bg-[var(--mrd-accent-soft)] focus:outline-none">
          <div className="h-12 w-1 rounded-full bg-[#3B82F6]/70 transition group-hover:bg-[#3B82F6]" />
        </Separator>

        <Panel id="split-map" minSize="52%">
          <SatelliteMaritimeMap variant="split" />
        </Panel>
      </Group>
    </div>
  );
};
