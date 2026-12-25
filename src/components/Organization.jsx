import React, { useEffect, useState } from 'react';
import './Organization.css';
import { getApiErrorMessage } from '../api/client';
import { getOrganizationTree, getDepartments } from '../api/ems';

function nodeMatchesQuery(node, deptById, query) {
  if (!query) return true;
  const q = query.toLowerCase();
  const deptName = (node.department_id ? deptById[node.department_id] : '') || '';
  const selfMatch =
    node.full_name.toLowerCase().includes(q) ||
    node.role.toLowerCase().includes(q) ||
    deptName.toLowerCase().includes(q);
  if (selfMatch) return true;
  return (node.children || []).some((child) =>
    nodeMatchesQuery(child, deptById, query)
  );
}

function OrgBranch({ node, deptById, depth = 0, searchQuery = '' }) {
  const [expanded, setExpanded] = useState(true);
  const nodeClass =
    depth === 0 ? 'ceo-node' : depth === 1 ? 'dept-node' : 'team-node';
  const deptName = node.department_id ? deptById[node.department_id] : null;
  const visibleChildren = (node.children || []).filter((child) =>
    nodeMatchesQuery(child, deptById, searchQuery)
  );
  const hasChildren = visibleChildren.length > 0;
  const isExpanded = searchQuery ? true : expanded;

  return (
    <div
      className={`org-branch ${depth === 0 ? 'is-root' : ''} ${
        visibleChildren.length === 1 ? 'single-child' : ''
      }`}
    >
      <div className="org-node-wrap">
        <div
          className={`org-node ${nodeClass} ${hasChildren ? 'expandable' : ''}`}
          onClick={() => {
            if (hasChildren && !searchQuery) setExpanded((prev) => !prev);
          }}
          title={hasChildren ? 'Click to expand or collapse team' : undefined}
        >
          <span className="node-role">
            {deptName || node.role.replace('_', ' ')}
          </span>
          <span className="node-divider">|</span>
          <span className="node-name">{node.full_name}</span>
          {hasChildren && (
            <span className="node-toggle" aria-hidden="true">
              {isExpanded ? '−' : `+${visibleChildren.length}`}
            </span>
          )}
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div
          className={`org-children-row ${
            visibleChildren.length === 1 ? 'is-single' : ''
          }`}
        >
          {visibleChildren.map((child) => (
            <OrgBranch
              key={child.id}
              node={child}
              deptById={deptById}
              depth={depth + 1}
              searchQuery={searchQuery}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Organization() {
  const [tree, setTree] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadOrg = async () => {
      setLoading(true);
      setError('');
      try {
        const [treeData, deptList] = await Promise.all([
          getOrganizationTree(),
          getDepartments(0, 100),
        ]);
        setTree(treeData);
        setDepartments(deptList);
      } catch (err) {
        setError(getApiErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };

    loadOrg();
  }, []);

  const deptById = Object.fromEntries(departments.map((d) => [d.id, d.name]));
  const visibleRoots = tree.filter((rootNode) =>
    nodeMatchesQuery(rootNode, deptById, search.trim())
  );

  return (
    <div className="org-page">
      <header className="content-header">
        <h1>Organization chart</h1>
        <p>Option A • sidebar workspace</p>
      </header>

      {error && <p className="org-error">{error}</p>}

      <section className="org-card">
        <div className="org-card-header">
          <h2>Company reporting structure</h2>
          <input
            type="text"
            className="org-search-input"
            placeholder="Search people or teams..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {loading ? (
          <p className="org-empty">Loading organization tree...</p>
        ) : visibleRoots.length === 0 ? (
          <p className="org-empty">No organization structure available yet.</p>
        ) : (
          <div className="org-tree-wrapper">
            <div className="org-roots">
              {visibleRoots.map((rootNode) => (
                <OrgBranch
                  key={rootNode.id}
                  node={rootNode}
                  deptById={deptById}
                  depth={0}
                  searchQuery={search.trim()}
                />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
