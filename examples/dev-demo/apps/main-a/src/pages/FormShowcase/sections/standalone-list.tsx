import { useBiuI18n } from "@biugle/biu-runtime";
import { Button, Tag } from "@biugle/react-components";
import { Form, FormGroup, useForm } from "@biugle/react-form";
import { CapabilityActions } from "../../CapabilityPage/index.js";
import { defaultTeam } from "../mock.js";

export function StandaloneList() {
  const { $t } = useBiuI18n();
  const form = useForm({ defaultValues: defaultTeam });
  return (
    <FormGroup
      title={$t("独立列表与批量删除")}
      description={$t("通过 control 连接嵌套字段。连续点击两次批量删除，第二次会保留剩余两人。")}
      columns={1}
    >
      <Form.List control={form.control} name="team.members" minRows={1}>
        {(fields, operations, meta) => (
          <>
            <CapabilityActions>
              {fields.map((field) => (
                <Tag key={field.key}>{form.getValues(`team.members.${field.index}.name`)}</Tag>
              ))}
              <span role="status">
                {meta.errors ? $t("请检查成员信息") : $t("共 {count} 人", { count: fields.length })}
              </span>
            </CapabilityActions>
            <CapabilityActions>
              <Button size="small" onClick={() => operations.remove([0, 1])}>
                {$t("批量删除前两人")}
              </Button>
              <Button
                size="small"
                type="secondary"
                onClick={() => {
                  if (meta.errors) form.clearErrors("team.members");
                  else form.setError("team.members.0.name", { type: "manual" });
                }}
              >
                {meta.errors ? $t("清除字段错误") : $t("模拟字段错误")}
              </Button>
              <Button size="small" variant="outlined" onClick={() => form.reset()}>
                {$t("重置")}
              </Button>
            </CapabilityActions>
          </>
        )}
      </Form.List>
    </FormGroup>
  );
}
