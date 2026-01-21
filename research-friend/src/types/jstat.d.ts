declare module 'jstat' {
  interface JStatStatic {
    studentt: {
      inv(p: number, dof: number): number;
      cdf(x: number, dof: number): number;
    };
    centralF: {
      cdf(x: number, dof1: number, dof2: number): number;
    };
  }

  const jStat: JStatStatic;
  export default jStat;
}
