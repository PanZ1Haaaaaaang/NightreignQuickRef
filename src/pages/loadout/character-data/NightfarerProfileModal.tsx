import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { Button, Flex, Modal, Typography } from 'antd';
import CharacterAvatar from '@/components/common/CharacterAvatar';
import type { CharacterData } from '@/utils/dataManager';
import styles from './characterDataView.module.css';

interface NightfarerProfileModalProps {
  name?: string;
  characters: CharacterData;
  onChange: (name?: string) => void;
}

const NightfarerProfileModal = ({ name, characters, onChange }: NightfarerProfileModalProps) => {
  const names = Object.keys(characters);
  const profile = name ? characters[name] : undefined;
  const index = name ? names.indexOf(name) : -1;
  const previous = names.at(index - 1);
  const next = names[index + 1] ?? names[0];

  return (
    <Modal
      centered
      open={!!profile}
      onCancel={() => onChange()}
      title={
        name && (
          <span aria-live="polite">
            <CharacterAvatar name={name} size={36} className={styles.profileTitle} />
          </span>
        )
      }
      footer={
        profile && (
          <Flex align="center" justify="space-between" className={styles.profileNav}>
            <Button
              aria-label={`上一位，${previous}`}
              icon={<LeftOutlined />}
              onClick={() => onChange(previous)}
              autoInsertSpace={false}
            >
              {previous}
            </Button>
            <Typography.Text type="secondary">
              {index + 1} / {names.length}
            </Typography.Text>
            <Button
              aria-label={`下一位，${next}`}
              icon={<RightOutlined />}
              iconPlacement="end"
              onClick={() => onChange(next)}
              autoInsertSpace={false}
            >
              {next}
            </Button>
          </Flex>
        )
      }
    >
      {profile && (
        <div className={styles.profileBody}>
          <p>{profile.角色介绍}</p>
          <div className={styles.profileCombat}>
            <strong>战斗特点</strong>
            <p>{profile.战斗特点}</p>
            <strong>擅长武器</strong>
            {profile.擅长武器}
          </div>
        </div>
      )}
    </Modal>
  );
};

export default NightfarerProfileModal;
