import { parseFlowchart, detectDiagramType, parseERDiagram } from './parser';
import { layoutGraph } from './layout';
import { layoutERDiagram } from './layout/erLayout';
import { renderToFigJam } from './renderer';
import { renderERToFigJam } from './renderer/erRenderer';

// Show the plugin UI
figma.showUI(__html__, {
  width: 420,
  height: 420,
  themeColors: true,
});

// Handle messages from the UI
figma.ui.onmessage = async (msg: { type: string; code?: string }) => {
  if (msg.type === 'cancel') {
    figma.closePlugin();
    return;
  }

  if (msg.type === 'generate' && msg.code) {
    try {
      const diagramType = detectDiagramType(msg.code);

      if (diagramType === 'erDiagram') {
        const diagram = parseERDiagram(msg.code);
        const layout = layoutERDiagram(diagram);
        const nodes = await renderERToFigJam(diagram, layout);

        figma.currentPage.selection = nodes;
        figma.viewport.scrollAndZoomIntoView(nodes);
        figma.closePlugin(
          `Created ${diagram.entities.size} entities and ${diagram.relationships.length} relationships`
        );
      } else {
        const flowchart = parseFlowchart(msg.code);
        const layout = layoutGraph(flowchart);
        const nodes = await renderToFigJam(flowchart, layout);

        figma.currentPage.selection = nodes;
        figma.viewport.scrollAndZoomIntoView(nodes);
        figma.closePlugin(
          `Created ${flowchart.nodes.size} nodes and ${flowchart.edges.length} connections`
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to parse diagram';
      figma.ui.postMessage({ type: 'error', message });
    }
  }
};
