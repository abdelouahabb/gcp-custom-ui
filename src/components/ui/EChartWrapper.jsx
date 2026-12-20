import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts/core';
import {
  BarChart,
  LineChart,
  ScatterChart,
  GaugeChart,
  GraphChart,
} from 'echarts/charts';
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkLineComponent,
  TitleComponent,
} from 'echarts/components';
import { CanvasRenderer } from 'echarts/renderers';

// Register only the ECharts charts, components, and renderer actually used across CloudPulse.
echarts.use([
  BarChart,
  LineChart,
  ScatterChart,
  GaugeChart,
  GraphChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkLineComponent,
  TitleComponent,
  CanvasRenderer,
]);

export { echarts };

export default function EChartWrapper({
  option,
  style,
  className = '',
  notMerge = false,
  lazyUpdate = false,
  onEvents,
  opts,
  theme,
}) {
  const containerRef = useRef(null);
  const instanceRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    const chart = echarts.init(el, theme, opts);
    instanceRef.current = chart;

    let rafId = null;
    const handleResize = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (instanceRef.current && !instanceRef.current.isDisposed()) {
          instanceRef.current.resize();
        }
      });
    };

    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(handleResize);
      ro.observe(el);
    } else {
      window.addEventListener('resize', handleResize);
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (ro) {
        ro.disconnect();
      } else {
        window.removeEventListener('resize', handleResize);
      }
      if (!chart.isDisposed()) {
        chart.dispose();
      }
      instanceRef.current = null;
    };
  }, [theme, opts]);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart || chart.isDisposed() || !option) return;
    chart.setOption(option, { notMerge, lazyUpdate });
  }, [option, notMerge, lazyUpdate, theme, opts]);

  useEffect(() => {
    const chart = instanceRef.current;
    if (!chart || chart.isDisposed() || !onEvents) return undefined;

    const entries = Object.entries(onEvents).filter(
      ([, handler]) => typeof handler === 'function'
    );
    entries.forEach(([eventName, handler]) => {
      chart.on(eventName, handler);
    });

    return () => {
      if (chart.isDisposed()) return;
      entries.forEach(([eventName, handler]) => {
        chart.off(eventName, handler);
      });
    };
  }, [onEvents, theme, opts]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ height: 300, width: '100%', ...style }}
    />
  );
}
