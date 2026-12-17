import { Select, type SelectProps } from 'antd';
import SkillLabel from '@/components/common/SkillLabel';

type SkillSelectProps = Pick<
  SelectProps<number, { value: number; label: string }>,
  'id' | 'value' | 'options' | 'onChange' | 'aria-label'
>;

// 保留纯文本 label 供搜索使用，选项与选中值都按参数 ID 配图。
export default function SkillSelect(props: SkillSelectProps) {
  return (
    <Select
      {...props}
      showSearch={{ optionFilterProp: 'label' }}
      optionRender={({ data }) => (
        <SkillLabel paramId={data.value} size={20}>
          {data.label}
        </SkillLabel>
      )}
      labelRender={({ label }) => (
        <SkillLabel paramId={props.value ?? undefined} size={20}>
          {label}
        </SkillLabel>
      )}
    />
  );
}
