'use strict';

const domains = {
  health: ['Healthcare', '医疗', 'Book and check a clinic appointment.', '预约门诊，核对并修改预约。'],
  safety: ['Digital safety', '数字安全', 'Check a fee request through a trusted service.', '通过可信渠道核实缴费请求。'],
  travel: ['Transportation', '出行', 'Choose a route that fits your journey.', '根据出行需要选择路线。'],
  shop: ['Shopping', '购物', 'Change a quantity before collection.', '自提前修改所需数量。'],
  meal: ['Food and dining', '餐饮', 'Adjust ingredients before saving an order.', '保存订单前调整配料。'],
  living: ['Home services', '居家服务', 'Check a duplicate household statement.', '核对重复的生活账单。'],
  study: ['Digital learning', '数字学习', 'Bookmark a lesson and return to your place.', '保存课程书签并回到学习位置。']
};
const course = [['Understand', '认识预约', 'A slot reserves time with a department at one clinic. A booking is only saved after you check and confirm it.', '时段指某家门诊的一个科室可以预约的时间。核对并确认后才会保存预约。'], ['See how it works', '观看过程', 'Follow a booking from the phone to a saved visit. Pause at the review slip to see which details can still change.', '观察从手机主屏到保存预约的全过程。在核对单暂停，查看哪些内容还能修改。'], ['Practise with support', '在帮助下练习', 'Keep the appointment brief beside the phone. Ask for a reminder, a clue about this screen, or the next action.', '对照手机旁的预约要求操作。可请求目标提醒、当前界面线索或具体操作指导。'], ['Try on your own', '自主尝试', 'Use a different clinic or time. Reading support remains available throughout the task.', '换一个门诊或时段自行尝试。全程可使用阅读辅助。'], ['Check and recover', '核对与纠错', 'Read the clinic, department, day and time separately. Reopen just the detail that differs from your brief.', '逐项核对门诊、科室、日期与时间。只需重新打开与任务不符的项目。'], ['Take it into daily life', '联系日常生活', 'On a familiar service, look for an appointments list and its change or cancel policy. Only share information required by a service you have verified.', '在熟悉的真实服务中查找预约记录及改约、取消规则。先核实服务，仅提供办理所需的信息。']];
const steps = {
  home: ['Phone home', '手机主屏', 'Find the service yourself. The app grid is one way back if you open the wrong place.', '从手机主屏找到服务。如果进入其他应用，可以回到这里。'],
  entry: ['Neighbourhood Care', '社区医疗', 'Booking a new visit and managing a saved visit start in different places.', '新预约和管理既有预约使用不同入口。'],
  clinic: ['Find a clinic', '查找门诊', 'Check the clinic name before considering its departments. Search only the fictional directory.', '先核对门诊名称，再查看科室。搜索仅限虚构的门诊名录。'],
  dept: ['Departments', '选择科室', 'A department is a service within the selected clinic. Choose the one named in the brief.', '科室属于所选门诊。按任务要求选择相应科室。'],
  date: ['Date and time', '日期与时段', 'A day can contain several slots. Select the date first, then compare the available times.', '一天可能有多个时段。先选日期，再比较可约时间。'],
  review: ['Review visit', '核对预约', 'Read each line before confirming. Change a single detail without re-entering the entire booking.', '确认前逐行阅读，可以只修改一项，无需重新填写整个预约。'],
  done: ['Visit saved', '预约已保存', 'Open visits to find the booking again. It stays on this device.', '在预约记录中可再次找到这笔预约。它只保存在本设备。'],
  other: ['Community notices', '社区公告', 'Return to the phone home to find another service.', '返回手机主屏可查找其他服务。'],
  history: ['My visits', '我的预约', 'Manage saved visits on this device.', '管理本设备上保存的预约。']
};
const clinics = [['Willow Clinic', '柳溪门诊', 'Garden quarter', '花园街区'], ['Harbour Clinic', '港湾门诊', 'East quay', '东岸码头'], ['Orchard Clinic', '果园门诊', 'North square', '北广场']];
const depts = [['General care', '全科'], ['Eye care', '眼科'], ['Dental care', '口腔科']];
const days = [['Tue 8', '周二 8日'], ['Wed 9', '周三 9日'], ['Thu 10', '周四 10日'], ['Fri 11', '周五 11日']];
const times = ['09:00', '10:00', '14:00', '15:30'];
// Each row lists appointment slots offered by a fictional service day.
const serviceDays = [[0,1,2],[0,1,3],[0,2,3],[1,2,3]];
function slotsFor({clinic,dept,day}) {
  if (!clinics[clinic] || !depts[dept] || !days[day]) return [];
  const rotation = [[0,2,1],[1,2,3],[2,3,0]][clinic][dept];
  return serviceDays[(rotation + day) % serviceDays.length];
}
const variants = [[0,0,0,1],[1,1,2,2],[2,2,1,0],[0,1,3,3]].map(([clinic,dept,day,preferred])=>{
  const available=slotsFor({clinic,dept,day});
  return [clinic,dept,day,available.includes(preferred)?preferred:available[0]];
});
const teachingNotes=[
 ['Read the building name first. Two clinics may both offer eye care. The department identifies the service inside the building; the slot identifies one day and time. Tap each line on the practice slip.','先看门诊名：两家门诊都可能有眼科。科室表示院内服务，时段表示具体日期和时间。点选票据的每一行查看含义。'],
 ['Pause before confirmation. Can you find where the visit will take place and when to arrive? Replay just the step you want to see again.','在确认前暂停。你能从票据上找到就诊地点和到达时间吗？可以只重看需要的步骤。'],
 ['If search gives no matches, clear the neighbourhood or clinic name. Look through the directory before asking for a clue.','若没有搜索结果，清除街区或门诊名称。先浏览名录，再决定是否需要线索。'],
 ['Read your new brief before opening the phone. A familiar route may now lead to a different department. You can enlarge the text throughout.','打开手机前先读新任务。同样的操作路径可能通向不同科室。全程都可以放大文字。'],
 ['Check the date separately from the time. Open Edit beside the detail, select its replacement and read the updated slip before confirming. A filled form is still a draft.','分别核对日期与时间。在相应行点修改，选择新值，重读核对单后再确认。填完表单时仍是草稿。'],
 ['Find the saved receipt under My visits. Change time keeps the visit; cancellation removes it after a second check. In a real service, first check its own cancellation rules.','在“我的预约”中找回确认单。改约保留该笔预约；取消则在二次确认后移除。使用真实服务时先了解其取消规则。']
];
