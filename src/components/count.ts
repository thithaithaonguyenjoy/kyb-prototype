/** Character counter as in the design: "0/50" (antd default is "0 / 50"). */
export const COUNT = {
  formatter: ({ count, maxLength }: { count: number; maxLength?: number }) => `${count}/${maxLength}`,
};
