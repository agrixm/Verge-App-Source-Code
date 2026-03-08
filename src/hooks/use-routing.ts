import { useCallback } from 'react';
import { ROUTE_GRAPH } from '../constants/map-data';

export const useRouting = () => {
    const findShortestPath = useCallback((startNodeId: string, endNodeId: string): string[] | null => {
        // Build a strictly bidirectional graph at runtime to prevent unlinked vertices
        const graph: Record<string, string[]> = {};
        for (const [node, neighbors] of Object.entries(ROUTE_GRAPH)) {
            if (!graph[node]) graph[node] = [];
            for (const neighbor of neighbors) {
                if (!graph[neighbor]) graph[neighbor] = [];
                if (!graph[node].includes(neighbor)) graph[node].push(neighbor);
                if (!graph[neighbor].includes(node)) graph[neighbor].push(node);
            }
        }

        if (!graph[startNodeId] || !graph[endNodeId]) {
            return null;
        }

        const queue: string[][] = [[startNodeId]];
        const visited = new Set<string>([startNodeId]);

        while (queue.length > 0) {
            const path = queue.shift();
            if (!path) continue;

            const nodeId = path[path.length - 1];

            if (nodeId === endNodeId) {
                return path;
            }

            const neighbors = graph[nodeId];
            if (neighbors) {
                for (const neighbor of neighbors) {
                    if (!visited.has(neighbor)) {
                        visited.add(neighbor);
                        const newPath = [...path, neighbor];
                        queue.push(newPath);
                    }
                }
            }
        }

        return null;
    }, []);

    return { findShortestPath };
};
