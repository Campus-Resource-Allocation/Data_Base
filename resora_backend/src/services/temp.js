const departmentService = require("./department_service");

async function run() {
//   await departmentService.create("Computer Science");
//   console.log("Department added!");

  const all = await departmentService.get_all();
  console.log("All Departments:", all);

//   await departmentService.delete(6);
//   console.log("Department deleted:", 6);
}

run();