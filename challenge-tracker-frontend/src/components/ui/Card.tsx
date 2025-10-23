import { cn } from '../../lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

interface CardBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

const Card = ({ className, children, ...props }: CardProps) => (
  <div className={cn('card', className)} {...props}>
    {children}
  </div>
);

const CardHeader = ({ className, children, ...props }: CardHeaderProps) => (
  <div className={cn('card-header', className)} {...props}>
    {children}
  </div>
);

const CardBody = ({ className, children, ...props }: CardBodyProps) => (
  <div className={cn('card-body', className)} {...props}>
    {children}
  </div>
);

const CardFooter = ({ className, children, ...props }: CardFooterProps) => (
  <div className={cn('card-footer', className)} {...props}>
    {children}
  </div>
);

export { Card, CardHeader, CardBody, CardFooter };