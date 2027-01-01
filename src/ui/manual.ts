import type { Language } from './world.ts'

export const headings={
  zh:{controls:'操作',hints:'提示',keys:'键盘与鼠标',pad:'手柄'},
  en:{controls:'Controls',hints:'Hints',keys:'Keyboard and mouse',pad:'Gamepad'},
}

export function manual(lang:Language,story:boolean) {
  const t=headings[lang]
  const say=(zh:string,en:string)=>lang==='zh'?zh:en
  const rows=[
    ['移动','Move','W A S D',say('左摇杆','Left stick')],
    ['环顾','Look',say('移动鼠标','Mouse'),say('右摇杆','Right stick')],
    ['奔跑','Run','Shift',say('按下左摇杆或按住 LB','Click left stick or hold LB')],
    ['跳跃','Jump',say('空格','Space'),'A'],
    ['上升','Rise',say('空格 或 E','Space or E'),'A'],
    ['下降','Descend','C '+say('或','or')+' Q','B'],
    ['上下船、骑乘、通行','Board, ride, leave or cross','F','X'],
    ['选择港口','Choose a harbour','H', 'Y'],
    ['前一港口','Previous harbour','Shift + H', 'LB + Y'],
    ['启航','Cast off',say('回车、F 或静候两秒','Enter, F or wait two seconds'),say('X 或静候两秒','X or wait two seconds')],
    ['海图','Sea chart','M','Back'],
    ['自由飞行','Free flight','G',say('方向键上','D-pad up')],
    ['菜单','Menu','Esc','Start'],
    ['脱离卡点','Free me','T',say('在菜单中选择','In the menu')],
    ['回到沉眠之门','Return to the Gate','R',say('在菜单中选择','In the menu')],
  ]
  if(story) rows.push(['下一章','Next chapter','N','RB'])
  return '<table><thead><tr><th></th><th>'+t.keys+'</th><th>'+t.pad+'</th></tr></thead><tbody>'+
    rows.map(([zh,en,key,pad])=>'<tr><th>'+say(zh,en)+'</th><td>'+key+'</td><td>'+pad+'</td></tr>').join('')+
    '</tbody></table>'
}
