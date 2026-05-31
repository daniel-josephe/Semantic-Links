import React, { useEffect, useRef } from 'react';
import { Modal, Spin, message } from 'antd';
import { Network } from 'vis-network/standalone/esm/vis-network';
import { apiUrl } from '../../utils/api';

const TermGraph = ({ visible, onClose, termId }) => {
    const containerRef = useRef(null);
    const networkRef = useRef(null);
    const [loading, setLoading] = React.useState(false);

    useEffect(() => {
        if (visible && termId) {
            fetchGraphData();
        }
        // eslint-disable-next-line
    }, [visible, termId]);

    const fetchGraphData = async () => {
        setLoading(true);
        if (!containerRef.current) return;
        containerRef.current.innerHTML = '';
        try {
            const response = await fetch(apiUrl(`terms/${termId}/connections/`), {
                headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
            });
            if (!response.ok) throw new Error('Ошибка при получении связей');
            const data = await response.json();
            // Формируем данные для vis.js
            const nodes = [
                { id: data.term.id, label: data.term.name, color: '#1890ff' },
                ...data.connected_terms.map(t => ({
                    id: t.id,
                    label: t.name,
                    color: '#52c41a'
                }))
            ];
            const edges = data.links.map(link => ({
                from: link.source.id,
                to: link.target.id,
                label: link.link_type,
                arrows: 'to'
            }));
            // Создаем граф
            networkRef.current = new Network(containerRef.current, { nodes, edges }, {
                nodes: {
                    shape: 'dot',
                    size: 20,
                    font: { size: 16 }
                },
                edges: {
                    font: { align: 'middle' },
                    color: '#848484',
                    arrows: { to: { enabled: true, scaleFactor: 0.7 } }
                },
                physics: { stabilization: true }
            });
        } catch (error) {
            message.error('Ошибка при загрузке связей: ' + error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Modal
            title="Граф связей термина"
            open={visible}
            onCancel={onClose}
            width={800}
            footer={null}
            destroyOnClose
        >
            <div style={{ position: 'relative', width: '100%', height: '600px', background: '#f0f2f5', borderRadius: '4px' }}>
                {loading && (
                    <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', zIndex: 2 }}>
                        <Spin size="large" />
                    </div>
                )}
                <div
                    ref={containerRef}
                    style={{ width: '100%', height: '100%' }}
                />
            </div>
        </Modal>
    );
};

export default TermGraph; 