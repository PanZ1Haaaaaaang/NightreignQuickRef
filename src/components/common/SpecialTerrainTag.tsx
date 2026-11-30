import { Tag } from 'antd';
import { findSpecialTerrain } from '@/config/terrainConfig';

const SpecialTerrainTag = ({ name, label = name }: { name: string; label?: string }) => (
  <Tag color={findSpecialTerrain(name)?.color} style={{ marginInlineEnd: 0 }}>
    {label}
  </Tag>
);

export default SpecialTerrainTag;
