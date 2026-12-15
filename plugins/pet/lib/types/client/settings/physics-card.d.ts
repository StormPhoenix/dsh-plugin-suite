/**
 * 物理卡（全局）：重力、弹性、地面摩擦、抛掷力度，以及顶部反弹 / 宠物互撞 / 拖拽弹簧跟手 / 撞击动画 / 飞行倾斜几个开关。
 * 标题行右侧带「恢复默认」：取内置默认值回填本卡字段并立即保存，不动「移动端效果」卡里的震动与体感开关。
 * 其余控件只改本地状态，随「保存」整包写入；浏览器保存后即时生效，桌面端由保存触发的 Helper 重启重读——
 * physics 在 sprite 构造时只读一次，所以平时这里不写盘。
 * 碰撞震动与两个体感开关依赖手机硬件，放在「移动端效果」卡里。
 * @module dsh-pet/src/client/settings/physics-card
 */
import type { FunctionComponent } from 'react';
import type { PhysicsParams } from '../../shared/types.ts';
import type { SettingsRuntime } from './runtime.ts';
/** 物理卡的输入。 */
export interface PhysicsCardProps {
    /** 保存中或配置未就绪时禁用全部控件。 */
    busy: boolean;
    /** 当前物理参数。 */
    physics: PhysicsParams;
    /** 内置默认物理参数；读不到默认值时不给「恢复默认」按钮。 */
    defaults: PhysicsParams | null;
    /** 恢复默认：只带本卡字段；外壳先弹确认，确认后才填表并保存。 */
    onReset: (patch: Partial<PhysicsParams>) => void;
    /** 改物理参数的若干字段。 */
    onChange: (patch: Partial<PhysicsParams>) => void;
}
/**
 * 造物理卡。
 *
 * @param rt - 注入的 react 能力与翻译函数。
 * @returns 卡片组件。
 */
export declare function makePhysicsCard(rt: SettingsRuntime): FunctionComponent<PhysicsCardProps>;
