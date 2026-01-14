'use client';

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import ForceGraph2D to avoid SSR issues
const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), {
    ssr: false,
    loading: () => (
        <div className="flex items-center justify-center h-[500px] text-slate-400">
            Loading graph visualization...
        </div>
    ),
});

interface GraphNode {
    id: string;
    name: string;
    type?: string;
    val?: number;
}

interface GraphLink {
    source: string;
    target: string;
    distance: number;
}

interface GraphData {
    nodes: GraphNode[];
    links: GraphLink[];
}

interface CampusGraphProps {
    adjacencyList: Record<string, { destination: string; distance: number }[]>;
    locations: { code: string; name: string; type?: string }[];
}

export function CampusGraph({ adjacencyList, locations }: CampusGraphProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [dimensions, setDimensions] = useState({ width: 800, height: 500 });
    const [graphData, setGraphData] = useState<GraphData>({ nodes: [], links: [] });

    // Convert adjacency list to graph format
    useEffect(() => {
        const nodes: GraphNode[] = locations.map((loc) => ({
            id: loc.code,
            name: loc.name,
            type: loc.type,
            val: 10, // Node size
        }));

        // Create links from adjacency list (avoid duplicates for undirected graph)
        const linkSet = new Set<string>();
        const links: GraphLink[] = [];

        Object.entries(adjacencyList).forEach(([source, edges]) => {
            edges.forEach((edge) => {
                const key = [source, edge.destination].sort().join('-');
                if (!linkSet.has(key)) {
                    linkSet.add(key);
                    links.push({
                        source,
                        target: edge.destination,
                        distance: edge.distance,
                    });
                }
            });
        });

        setGraphData({ nodes, links });
    }, [adjacencyList, locations]);

    // Handle container resizing
    useEffect(() => {
        const updateDimensions = () => {
            if (containerRef.current) {
                setDimensions({
                    width: containerRef.current.offsetWidth,
                    height: 500,
                });
            }
        };

        updateDimensions();
        window.addEventListener('resize', updateDimensions);
        return () => window.removeEventListener('resize', updateDimensions);
    }, []);

    // Color mapping for location types
    const getNodeColor = (node: GraphNode) => {
        switch (node.type?.toLowerCase()) {
            case 'food': return '#ef4444'; // Red for cafeterias
            case 'academic': return '#3b82f6'; // Blue for academic buildings
            case 'residential': return '#22c55e'; // Green for hostels
            case 'facility': return '#f59e0b'; // Amber for facilities
            default: return '#6366f1'; // Indigo default
        }
    };

    return (
        <div ref={containerRef} className="relative bg-slate-50/50 rounded-xl overflow-hidden border border-slate-200">
            {graphData.nodes.length > 0 && (
                <ForceGraph2D
                    graphData={graphData}
                    width={dimensions.width}
                    height={dimensions.height}
                    backgroundColor="transparent"
                    nodeLabel={(node) => `${(node as GraphNode).name}`}
                    nodeColor={(node) => getNodeColor(node as GraphNode)}
                    nodeRelSize={8}
                    linkColor={() => 'rgba(148, 163, 184, 0.6)'}
                    linkWidth={2}
                    linkLabel={(link) => `${(link as GraphLink).distance}m`}
                    linkDirectionalParticles={0}
                    nodeCanvasObject={(node, ctx, globalScale) => {
                        const gNode = node as GraphNode & { x: number; y: number };
                        const label = gNode.name;
                        const fontSize = 12 / globalScale;
                        ctx.font = `${fontSize}px Inter, sans-serif`;

                        // Draw node circle
                        ctx.beginPath();
                        ctx.arc(gNode.x, gNode.y, 8, 0, 2 * Math.PI);
                        ctx.fillStyle = getNodeColor(gNode);
                        ctx.fill();
                        ctx.strokeStyle = 'white';
                        ctx.lineWidth = 2 / globalScale;
                        ctx.stroke();

                        // Draw label below node
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'top';
                        ctx.fillStyle = '#1e293b';
                        ctx.fillText(label, gNode.x, gNode.y + 12);
                    }}
                    linkCanvasObject={(link, ctx, globalScale) => {
                        const gLink = link as GraphLink & {
                            source: { x: number; y: number };
                            target: { x: number; y: number };
                        };

                        // Draw link line
                        ctx.beginPath();
                        ctx.moveTo(gLink.source.x, gLink.source.y);
                        ctx.lineTo(gLink.target.x, gLink.target.y);
                        ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
                        ctx.lineWidth = 2 / globalScale;
                        ctx.stroke();

                        // Draw distance label at midpoint
                        const midX = (gLink.source.x + gLink.target.x) / 2;
                        const midY = (gLink.source.y + gLink.target.y) / 2;
                        const fontSize = 10 / globalScale;
                        ctx.font = `${fontSize}px Inter, sans-serif`;
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillStyle = 'rgba(100, 116, 139, 0.9)';
                        ctx.fillText(`${gLink.distance}m`, midX, midY);
                    }}
                    d3VelocityDecay={0.4}
                    cooldownTicks={100}
                />
            )}

            {/* Legend */}
            <div className="absolute bottom-4 left-4 glass-card rounded-lg p-3 text-xs">
                <div className="font-medium mb-2 text-slate-700">Location Types</div>
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-red-500" />
                        <span className="text-slate-600">Food</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-blue-500" />
                        <span className="text-slate-600">Academic</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-green-500" />
                        <span className="text-slate-600">Residential</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-amber-500" />
                        <span className="text-slate-600">Facility</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
