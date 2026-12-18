import cx from 'classnames';
import type Quill from 'quill';
import type { ToolbarConfig } from 'quill/modules/toolbar.js';
import { useEffect, useRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { DEFAULT_MAX_LENGTH } from './constants';
import { loadQuill } from './loader';
import type { ToolbarLabelsConfig } from './plugins';
import { toHexColor } from './utils';

export interface ReactQuillProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  /**
   * 初始 HTML 内容，只在挂载时应用一次。
   */
  defaultValue?: string;
  /**
   * 受控 HTML 内容。与编辑器当前内容不一致时替换编辑器内容。
   */
  value?: string;
  /**
   * 编辑内容变化时回调，参数为语义化 HTML（空格已还原、颜色为 hex）。
   */
  onChange?: (html: string) => void;
  /**
   * 追加到根节点的 className。
   * @default ''
   */
  className?: string;
  /**
   * 传给 Quill toolbar 模块的工具栏配置。
   * @default [['bold', 'italic', 'underline', 'strike'], [{ color: [] }, { background: [] }], [{ align: [] }]]
   */
  toolbar?: ToolbarConfig;
  /**
   * 工具栏字数上限，`0` 表示关闭计数。
   * @default 500
   */
  maxLength?: number;
  /**
   * 内容为空时的占位文案。
   */
  placeholder?: string;
  /**
   * 光标停在空位（`blank` 格式）末尾时，按 → 或 ↓ 自动解除该格式，
   * 避免后续打字继续被吸进空位。空格不参与，否则 "look after" 这类词组答案会被拆开。
   * @default true
   */
  autoReleaseBlank?: boolean;
  /**
   * 工具栏图标文字标签。默认关闭以保持纯图标外观。
   * - `false` 不显示；`true` 为全部按钮显示内置中文文案；
   * - 传对象则精确控制：`{ bold: '粗体', color: '字色' }` 只给列出的格式加标签，
   *   还支持 `{ labels, collapseBelow }` 高级写法（窄屏折叠）。
   * 键为 Quill 格式名；按钮和 picker（颜色/背景/对齐）都支持。
   * @default false
   */
  toolbarLabels?: ToolbarLabelsConfig;
  /**
   * 编辑器下方的附加内容（如输出预览区）。
   */
  children?: ReactNode;
}

const CLASS_NAME = 'react-quill';

const TOOLBAR: ToolbarConfig = [
  ['bold', 'italic', 'underline', 'strike'],
  [{ color: [] }, { background: [] }],
  [{ align: [] }],
];

export const ReactQuill = ({
  defaultValue,
  value,
  onChange,
  className,
  toolbar,
  maxLength = DEFAULT_MAX_LENGTH,
  placeholder,
  autoReleaseBlank = true,
  toolbarLabels = false,
  children,
  ...rest
}: ReactQuillProps) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const quillRef = useRef<Quill | null>(null);
  const lastHtmlRef = useRef('');
  const mountedRef = useRef(false);
  const onChangeRef = useRef(onChange);
  const detachLabelsRef = useRef<(() => void) | null>(null);
  const applyLabelsRef = useRef<((config: ToolbarLabelsConfig) => void) | null>(null);
  const toolbarLabelsRef = useRef(toolbarLabels);
  onChangeRef.current = onChange;
  toolbarLabelsRef.current = toolbarLabels;

  useEffect(() => {
    const editorEl = editorRef.current;
    if (!editorEl) return;

    let disposed = false;
    let instance: Quill | null = null;
    let detachRelease: (() => void) | null = null;

    // Quill 触碰 document，只能在浏览器里异步加载；插件注册在加载链里完成
    void loadQuill().then(({ Quill: QuillCtor, plugins }) => {
      if (disposed) return;

      const quill = new QuillCtor(editorEl, {
        theme: 'snow',
        placeholder,
        modules: {
          toolbar: toolbar ?? TOOLBAR,
          counter: maxLength > 0 ? { maxLength } : false,
        },
      });
      instance = quill;
      quillRef.current = quill;

      // 图标文字标签：拿到 toolbar 容器，注入函数存 ref 供 prop 变化时复用
      const toolbarModule = quill.getModule('toolbar') as { container: HTMLElement } | undefined;
      if (toolbarModule?.container) {
        const rootEl = editorEl.parentElement as HTMLElement;
        const toolbarEl = toolbarModule.container;
        const apply = (config: ToolbarLabelsConfig) => {
          detachLabelsRef.current?.();
          detachLabelsRef.current = plugins.formatToolbarLabels({
            root: rootEl,
            toolbar: toolbarEl,
            config,
          });
        };
        applyLabelsRef.current = apply;
        apply(toolbarLabelsRef.current);
      }

      // 空位的格式有黏性：光标贴末尾时按 →/↓ 解除，避免后续文字被吸进空位
      if (autoReleaseBlank) detachRelease = plugins.attachBlankFormatRelease(quill);

      // value 优先于 defaultValue 作为初始内容
      const initial = value !== undefined ? value : defaultValue;
      if (initial) quill.clipboard.dangerouslyPasteHTML(initial);

      quill.on('text-change', () => {
        // contenteditable 里 Quill 用 &nbsp; 保护空格，对外还原成普通空格
        const html = toHexColor(quill.getSemanticHTML().replace(/&nbsp;/g, ' '));
        // 记住最后一次吐出的 html，回填同名 value 时跳过，避免打断输入
        lastHtmlRef.current = html;
        onChangeRef.current?.(html);
      });
    });

    return () => {
      disposed = true;
      detachRelease?.();
      detachLabelsRef.current?.();
      detachLabelsRef.current = null;
      applyLabelsRef.current = null;
      instance?.off('text-change');
      quillRef.current = null;
    };
    // 初始内容只在挂载时应用一次，后续更新走 value 同步 effect
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 外部 value 变化时同步进编辑器；首帧跳过（挂载时已应用）
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      return;
    }
    if (value === undefined || value === lastHtmlRef.current) return;
    quillRef.current?.clipboard.dangerouslyPasteHTML(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // toolbarLabels 变化时重新注入；Quill 未就绪时 apply 尚未挂载，由挂载链兜底
  useEffect(() => {
    applyLabelsRef.current?.(toolbarLabels);
  }, [toolbarLabels]);

  return (
    <div {...rest} data-component={CLASS_NAME} className={cx(CLASS_NAME, className)}>
      <div ref={editorRef} />
      {children}
    </div>
  );
};

// 构建期由 rslib 的 source.define 注入；用 typeof 守护，单测里未注入也不会抛错
const VERSION = typeof __PKG_VERSION__ === 'string' ? __PKG_VERSION__ : undefined;

ReactQuill.displayName = CLASS_NAME;
(ReactQuill as { version?: string }).version = VERSION;