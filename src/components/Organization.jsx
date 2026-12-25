import React, { useEffect, useState } from 'react';
import './Organization.css';
import { getApiErrorMessage } from '../api/client';
import { getOrganizationTree, getDepartments } from '../api/ems';

function OrgBranch({ node, deptById, depth = 0 }) {
  const nodeClass =
    depth === 0 ? 'ceo-node' : depth === 1 ? 'dept-node' : 'team-node';
  const deptName = node.department_id ? deptById[node.department_id] : null;

  return (
    <div className="org-branch">
      {depth > 0 && <div className="branch-line-top"></div>}
      <div className={`org-node ${nodeClass}`}>
        <span className="node-role">
          {deptName || node.role.replace('_', ' ')}
        </span>
        <span className="node-divider">|</span>
        <span className="node-name">{node.full_name}</span>
      </div>

      {node.children && node.children.length > 0 && (
        <>
          <div className="connector-vertical"></div>
          {node.children.length > 1 && (
            <div
              className="connector-horizontal"
              style={{ width: `calc(100% - ${100 / node.children.length}%)` }}
            ></div>
          )}
          <div className="org-children-row">
            {node.children.map((child) => (
              <OrgBranch
                key={child.id}
                node={child}
                deptById={deptById}
                depth={depth + 1}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function Organization() {
  const [tree, setTree] = useState([]);
  const [departments, setDepartments] = useState([]);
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

  return (
    <div className="org-page">
      <header className="content-header">
        <h1>Organization chart</h1>
        <p>Option A • sidebar workspace</p>
      </header>

      {error && <p className="org-error">{error}</p>}

      <section className="org-card">
        <h2>Company reporting structure</h2>

        {loading ? (
          <p className="org-empty">Loading organization tree...</p>
        ) : tree.length === 0 ? (
          <p className="org-empty">No organization structure available yet.</p>
        ) : (
          <div className="org-tree-wrapper">
            <div className="org-roots">
              {tree.map((rootNode) => (
                <OrgBranch
                  key={rootNode.id}
                  node={rootNode}
                  deptById={deptById}
                  depth={0}
                />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
