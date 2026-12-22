import { Tag } from 'antd'
import { dictColors } from '../../api/modules/dict'
import { useDict } from '../../hooks/useDict'
import type { DictValue } from '../../hooks/dict-cache'

export default function DictTag({ dictType, value }: { dictType: string; value?: DictValue }) {
  const { getOption, getLabel } = useDict(dictType)
  const option = getOption(value)
  return option
    ? <Tag color={dictColors[option.tagType]}>{option.label}</Tag>
    : <span>{getLabel(value)}</span>
}
