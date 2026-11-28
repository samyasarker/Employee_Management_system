import React from 'react';
import './Organization.css';

export default function Organization() {
    return (
        <div className="dashboard-container">
    

            <main className="main-content">
                <header className="content-header">
                    <h1>Organization chart</h1>
                    <p>Option A . sidebar workspace</p>
                </header>

                <section className="org-card">
                    <h2>Company reporting structure</h2>

                    <div className="org-tree-wrapper">
    
                        <div className="org-level top-level">
                            <div className="org-node ceo-node">
                                <span className="node-role">CEO</span>
                                <span className="node-divider">|</span>
                                <span className="node-name">Alex Morgan</span>
                            </div>
                        </div>

                       
                        <div className="connector-vertical"></div>
                        <div className="connector-horizontal-wrap">
                            <div className="connector-horizontal"></div>
                        </div>

                
                        <div className="org-level dept-level">
                            <div className="org-branch">
                                <div className="branch-line-top"></div>
                                <div className="org-node dept-node">
                                    <span className="node-role">HR</span>
                                    <span className="node-divider">|</span>
                                    <span className="node-name">Jamie Lee</span>
                                </div>
                            </div>

                            <div className="org-branch has-child">
                                <div className="branch-line-top"></div>
                                <div className="org-node dept-node">
                                    <span className="node-role">Engineering</span>
                                    <span className="node-divider">|</span>
                                    <span className="node-name">R. Patel</span>
                                </div>

                              
                                <div className="sub-connector-vertical"></div>

                                <div className="org-node team-node">
                                    <span className="node-role">Software team</span>
                                    <span className="node-divider">|</span>
                                    <span className="node-name">8 people</span>
                                </div>
                            </div>

                            <div className="org-branch">
                                <div className="branch-line-top"></div>
                                <div className="org-node dept-node">
                                    <span className="node-role">Operations</span>
                                    <span className="node-divider">|</span>
                                    <span className="node-name">C. Chen</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}